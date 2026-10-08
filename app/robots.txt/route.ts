const base = "https://iron-district-hits-demo.dbjerkhoel.chatgpt.site";

export function GET(){
  return new Response(`User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${base}/sitemap.xml\n`,{headers:{"content-type":"text/plain; charset=utf-8"}});
}
