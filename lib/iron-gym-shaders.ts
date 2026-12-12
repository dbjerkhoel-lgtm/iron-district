import type {IronMaterial, Vec3} from "./iron-webgl";

export type IronFixture = {position: Vec3; color: Vec3; range: number};
export type IronContactShadow = {x: number; z: number; rx: number; rz: number; angle?: number; strength?: number};

export const gymContactBounds = [-8.35, -12.4, 16.7, 28.7] as const;

// Each tile packs albedo in red and the two surface-height gradients in green and blue.
export const gymMaterialTiles: Record<NonNullable<IronMaterial["kind"]>, readonly [number, number, number]> = {
  concrete: [0,0,1.23],
  paint: [1,0,.85],
  bag: [2,0,1.8],
  leather: [2,0,1.8],
  metal: [3,0,2.2],
  canvas: [0,1,2.1],
  floor: [1,1,.72],
  rubber: [1,1,.82],
  plain: [2,1,1.24],
  net: [3,1,1.3],
  emissive: [0,0,0],
  poster: [0,0,0],
};

export function makeGymContactMap(shadows: readonly IronContactShadow[]): HTMLCanvasElement | null {
  const sheet = document.createElement("canvas");
  sheet.width = 112;
  sheet.height = 192;
  const ctx = sheet.getContext("2d");
  if (!ctx) return null;
  const [left, near, width, depth] = gymContactBounds;
  ctx.scale(sheet.width / width, sheet.height / depth);
  ctx.translate(-left, -near);
  for (const {x,z,rx,rz,angle=0,strength=.42} of shadows) {
    ctx.save();
    ctx.translate(x,z);
    ctx.rotate(angle);
    ctx.scale(rx,rz);
    const falloff = ctx.createRadialGradient(0,0,0,0,0,1);
    falloff.addColorStop(0,`rgba(0,0,0,${strength})`);
    falloff.addColorStop(.5,`rgba(0,0,0,${strength*.70})`);
    falloff.addColorStop(.8,`rgba(0,0,0,${strength*.22})`);
    falloff.addColorStop(1,"rgba(0,0,0,0)");
    ctx.fillStyle = falloff;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  return sheet;
}

// The room's broad lighting and fine materials use a forward pass. Contact occlusion is
// precomputed in floor space so all orbit angles see the same soft silhouettes.
export const gymFragment = `
  precision mediump float;
  varying vec3 vPoint;
  varying vec3 vNormal;
  varying vec2 vUv;
  uniform vec3 uCamera;
  uniform vec3 uColor;
  uniform vec3 uFog;
  uniform vec3 uLightPosition;
  uniform vec3 uLightColor;
  uniform sampler2D uTexture;
  uniform sampler2D uGymMaterials;
  uniform sampler2D uContacts;
  uniform vec3 uGymTile;
  uniform vec4 uContactBounds;
  uniform vec4 uFixtures[4];
  uniform vec3 uFixtureColor[4];
  uniform float uUseTexture;
  uniform float uKind;
  uniform float uRoughness;
  uniform float uMetalness;
  uniform vec3 uEmissive;
  uniform float uOpacity;
  uniform float uAmbient;
  uniform float uFogDensity;
  uniform float uHasContacts;

  vec3 lightFixture(vec4 lamp, vec3 color, vec3 normal) {
    vec3 delta = lamp.xyz - vPoint;
    float distanceSquared = max(dot(delta,delta),.04);
    float reach = max(1. - distanceSquared * lamp.w,0.);
    float incoming = max(dot(normal,delta),0.)*inversesqrt(distanceSquared);
    return color * reach * reach * incoming;
  }

  void main() {
    vec4 image = vec4(1.);
    if (uUseTexture > .5) image = texture2D(uTexture,vUv);
    float alpha = image.a*uOpacity;
    if (alpha < .014) discard;
    vec3 base = uColor*image.rgb;
    if (uKind == 6.) {
      gl_FragColor = vec4(base*(1.+uEmissive),alpha);
      return;
    }
    if (uKind == 5.) {
      vec2 mesh = abs(fract(vec2(vUv.x+vUv.y,vUv.x-vUv.y)*22.)-.5);
      if (min(mesh.x,mesh.y) > .065) discard;
    }

    vec3 norm = normalize(vNormal);
    if (!gl_FrontFacing) norm = -norm;
    vec3 viewDelta = uCamera - vPoint;
    float distanceSquared = max(dot(viewDelta,viewDelta),.001);
    vec3 view = viewDelta * inversesqrt(distanceSquared);
    if (uGymTile.z > .001) {
      vec2 uv = vPoint.xz;
      vec3 tangent = vec3(1.,0.,0.);
      vec3 bitangent = vec3(0.,0.,1.);
      if (abs(norm.y) < .77) {
        tangent = normalize(vec3(norm.z,0.,-norm.x));
        bitangent = cross(norm,tangent);
        uv = vec2(dot(vPoint,tangent),vPoint.y);
        if (uKind == 3. || uKind == 8.) uv = vUv * vec2(2.5,2.0);
      }
      vec2 tile = clamp(fract(uv*uGymTile.z),vec2(.006),vec2(.994));
      vec3 sampleTile = texture2D(uGymMaterials,(uGymTile.xy + tile)*vec2(.25,.5)).rgb;
      base *= .47 + sampleTile.r*.94;
      vec2 heightSlope = (sampleTile.gb - .5)*(.37 + uRoughness*.29);
      norm = normalize(norm + tangent*heightSlope.x + bitangent*heightSlope.y);
    }

    vec3 key = normalize(uLightPosition-vPoint);
    float diffuse = max(dot(norm,key),0.);
    float topLight = max(norm.y,.03);
    float edge = 1.-max(dot(view,norm),0.);
    float shine = max(dot(norm,normalize(key+view)),0.);
    shine = pow(shine,mix(7.,54.,1.-uRoughness))*diffuse;
    vec3 broadLight = uAmbient*(.60+.40*topLight) + diffuse*uLightColor*.62;
    vec3 practical = lightFixture(uFixtures[0],uFixtureColor[0],norm)
      + lightFixture(uFixtures[1],uFixtureColor[1],norm)
      + lightFixture(uFixtures[2],uFixtureColor[2],norm)
      + lightFixture(uFixtures[3],uFixtureColor[3],norm);

    float occlusion = 1.;
    if (uHasContacts > .5 && (uKind == 4. || uKind == 10.) && vPoint.y < .23 && topLight > .8) {
      vec2 shadow = (vPoint.xz-uContactBounds.xy)/uContactBounds.zw;
      occlusion -= .94*texture2D(uContacts,vec2(shadow.x,1.-shadow.y)).a;
    }
    vec3 highlights = uLightColor*(shine*mix(.22,.52,uMetalness)+edge*edge*.026);
    vec3 lit = (base*(broadLight+practical) + highlights)*occlusion;
    if (uKind == 7.) lit = mix(lit,base,.67);
    lit += base*uEmissive;
    float haze = min(.68,1.-1./(1.+uFogDensity*distanceSquared));
    gl_FragColor = vec4(mix(lit,uFog,haze),alpha);
  }
`;
