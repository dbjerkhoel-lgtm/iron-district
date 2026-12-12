import { ironSphere, type IronDrawable, type IronMaterial, type IronMesh, type IronRenderer, type Vec3 } from "./iron-webgl";

type Geometry = {
  positions: number[];
  normals: number[];
  indices: number[];
};

const wrap: IronMaterial = { color: [.76,.69,.58], kind: "canvas", roughness: .88 };
const darkWrap: IronMaterial = { color: [.29,.25,.20], kind: "canvas", roughness: .92 };
const skin: IronMaterial = { color: [.56,.30,.19], kind: "plain", roughness: .61 };
const vAdd = (a: Vec3, b: Vec3): Vec3 => [a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const vSub = (a: Vec3, b: Vec3): Vec3 => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const vScale = (v: Vec3, scale: number): Vec3 => [v[0]*scale,v[1]*scale,v[2]*scale];
const vCross = (a: Vec3, b: Vec3): Vec3 => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const vNorm = (v: Vec3): Vec3 => vScale(v,1/(Math.hypot(...v)||1));
const clamp = (value: number) => Math.min(1,Math.max(0,value));
const ease = (value: number) => {
  const t = clamp(value);
  return t*t*(3-2*t);
};

function fresh(): Geometry {
  return {positions:[],normals:[],indices:[]};
}

function tube(g: Geometry, rings: readonly {point:Vec3;width:number;depth:number}[], resolution=10) {
  const base = g.positions.length/3;
  for (const [row,ring] of rings.entries()) {
    const tangent = vNorm(vSub(rings[Math.min(rings.length-1,row+1)].point,rings[Math.max(0,row-1)].point));
    const crossX = vNorm(vCross(tangent,[0,0,1]));
    const crossZ = vNorm(vCross(crossX,tangent));
    for (let index=0;index<resolution;index++) {
      const angle = Math.PI*2*index/resolution;
      const x = Math.cos(angle), z = Math.sin(angle);
      g.positions.push(...vAdd(ring.point,vAdd(vScale(crossX,x*ring.width),vScale(crossZ,z*ring.depth))));
      g.normals.push(...vNorm(vAdd(vScale(crossX,x/(ring.width||1)),vScale(crossZ,z/(ring.depth||1)))));
      if (row+1 === rings.length) continue;
      const a = base+row*resolution+index;
      const b = base+row*resolution+(index+1)%resolution;
      g.indices.push(a,a+resolution,b,b,a+resolution,b+resolution);
    }
  }
}

function ellipse(g: Geometry, center: Vec3, radii: Vec3) {
  const sphere = ironSphere(1,skin,12,8);
  const offset = g.positions.length/3;
  for (let i=0;i<sphere.positions.length;i+=3) {
    const vector: Vec3 = [sphere.positions[i],sphere.positions[i+1],sphere.positions[i+2]];
    g.positions.push(vector[0]*radii[0]+center[0],vector[1]*radii[1]+center[1],vector[2]*radii[2]+center[2]);
    g.normals.push(...vNorm([vector[0]/radii[0],vector[1]/radii[1],vector[2]/radii[2]]));
  }
  for (const face of sphere.indices ?? []) g.indices.push(offset+face);
}

function mirror(g: Geometry, side: number, material: IronMaterial): IronMesh {
  if (side > 0) return {...g,material};
  const flipX = (value:number,index:number) => index%3===0 ? -value : value;
  return {
    positions:g.positions.map(flipX),
    normals:g.normals.map(flipX),
    indices:g.indices.map((index,position,all)=>position%3===1 ? all[position+1] : position%3===2 ? all[position-1] : index),
    material,
  };
}

const handModels = [{x:-.227,length:.57,angle:-.085},{x:-.082,length:.635,angle:-.02},{x:.065,length:.579,angle:.06},{x:.198,length:.466,angle:.17}];

function makeGeometry() {
  const bare = fresh(), tape = fresh(), chains = fresh(), digits = fresh();
  const forearm = [
    {point:[-.016,-1.48,-.1],width:.15,depth:.095},
    {point:[-.004,-1.05,-.07],width:.202,depth:.142},
    {point:[.006,-.69,-.03],width:.181,depth:.119},
    {point:[.005,-.30,0],width:.153,depth:.097},
    {point:[0,-.04,0],width:.171,depth:.088},
    {point:[.02,.16,-.004],width:.22,depth:.085},
  ] satisfies readonly {point:Vec3;width:number;depth:number}[];
  tube(bare,forearm,14);
  ellipse(bare,[0,.14,0],[.254,.33,.102]);
  ellipse(bare,[-.118,.085,.047],[.144,.225,.09]);
  for (let i=0;i<15;i++) {
    const y = -.87+i*.059;
    const radius = .178+Math.abs(y+.26)*.051;
    const material = i%4===0 ? chains : tape;
    tube(material,[
      {point:[0,y-.033,-.033],width:radius,depth:.124},
      {point:[0,y+.014,-.026],width:radius+.006,depth:.13},
      {point:[.002,y+.028,-.023],width:radius+.001,depth:.125},
    ],14);
  }
  for (const [i, y] of [-.055,.017,.09,.169,.24,.31].entries()) {
    const width = .221 + .037 * Math.sin(i/6*Math.PI);
    tube(i===0||i===4 ? chains : tape,[
      {point:[0,y-.047,-.004],width:width-.015,depth:.109},
      {point:[0,y+.011,.001],width,depth:.117},
      {point:[-.002,y+.023,.001],width:width-.006,depth:.114},
    ],14);
  }
  for (const {x,length,angle} of handModels) {
    const tip = x+length*angle;
    // A wide knuckle, two falange bends, rounded tips, and a negative gap on both sides.
    tube(digits,[
      {point:[x,-.025,-.030],width:.078,depth:.081},
      {point:[x,.046,-.010],width:.081,depth:.086},
      {point:[x+length*angle*.40,length*.34,.006],width:.068,depth:.071},
      {point:[x+length*angle*.71,length*.62,.036],width:.066,depth:.071},
      {point:[tip,length*.86,.068],width:.055,depth:.064},
      {point:[tip,length*.95,.078],width:.045,depth:.053},
      {point:[tip,length,.084],width:.018,depth:.023},
    ]);
  }
  tube(digits,[
    {point:[-.17,-.22,.003],width:.098,depth:.079},
    {point:[-.30,-.18,.029],width:.089,depth:.076},
    {point:[-.38,-.026,.072],width:.073,depth:.070},
    {point:[-.40,.114,.135],width:.059,depth:.056},
    {point:[-.36,.179,.164],width:.037,depth:.041},
    {point:[-.344,.194,.169],width:.019,depth:.022},
  ]);
  return {bare,tape,chains,digits};
}

export function createChalkHands(renderer: IronRenderer) {
  const model = makeGeometry();
  const hands = [-1,1].map(side=>({
    side,
    arm: [
      renderer.add(mirror(model.bare,side,skin)),
      renderer.add(mirror(model.tape,side,wrap)),
      renderer.add(mirror(model.chains,side,darkWrap)),
    ],
    fingers: renderer.add(mirror(model.digits,side,skin)),
  }));

  function pose(drawable: IronDrawable, at: Vec3, rotation: Vec3, scale: number, opacity: number) {
    drawable.position = at;
    drawable.rotation = rotation;
    drawable.scale = [scale,scale,scale];
    drawable.visible = opacity>.005;
    drawable.opacity = opacity;
  }

  return {
    update(seconds: number, mobile: boolean) {
      const approach=ease((seconds-.09)/.61);
      const recoil=ease((seconds-.75)/.38);
      const lower=ease((seconds-.93)/.68);
      const pressure=Math.max(0,1-Math.abs(seconds-.72)/.18);
      const opacity=1-ease((seconds-1.26)/.48);
      for (const {side,arm,fingers} of hands) {
        const scale = mobile ? .98 : 1.2;
        const roll = side*(.45*(1-approach) - .14*recoil);
        const yaw = side*(.19+.67*approach-.31*recoil);
        const pitch = -.15 + recoil*.08;
        const at:Vec3 = [
          side*(1.44-approach*1.28+recoil*.43),
          1.84+approach*.19-lower*1.74,
          8.47 + side*.026 - recoil*.29,
        ];
        for (const part of arm) pose(part,at,[pitch,yaw,roll],scale,opacity);
        const hinge:Vec3 = [-Math.sin(roll)*.29,Math.cos(roll)*.29,.016];
        pose(fingers,vAdd(at,vScale(hinge,scale)),[pitch+pressure*.44,yaw,roll],scale,opacity);
      }
    },
    remove() {
      for (const {arm,fingers} of hands) {
        for (const part of arm) part.remove();
        fingers.remove();
      }
    },
  };
}
