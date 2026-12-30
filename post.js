import * as T from 'three'
// Read the opaque scene depth in view space. The opaque and transparent
// color passes share a linear HDR target before a single filmic transform.
let target, pass, ortho
const size = new T.Vector2()
export function renderFrame(renderer, scene, camera) {
  if (!renderer.extensions.has('EXT_color_buffer_float') || window.lowEffects) {
    renderer.render(scene, camera)
    return
  }
  renderer.getDrawingBufferSize(size)
  if (!target) {
    target = new T.WebGLRenderTarget(size.x, size.y, {
      type: T.HalfFloatType,
      depthTexture: new T.DepthTexture(size.x, size.y),
    })
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    pass = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: {
          colorMap: { value: target.texture },
          zMap: { value: target.depthTexture },
          resolution: { value: size },
          clipPlanes: { value: new T.Vector2(camera.near, camera.far) },
          invProj: { value: camera.projectionMatrixInverse },
          camWorld: { value: camera.matrixWorld },
        },
        depthTest: false,
        depthWrite: false,
        vertexShader: `varying vec2 st;
   void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: `varying vec2 st;
   uniform sampler2D colorMap,zMap;
   uniform vec2 resolution,clipPlanes;
   uniform mat4 invProj,camWorld;
   float depthAt(vec2 uv){
     float n=clipPlanes.x,f=clipPlanes.y;
     return n*f/(f-texture2D(zMap,uv).x*(f-n));
   }
   vec3 viewPoint(vec2 uv,float z){
     vec4 p=invProj*vec4(uv*2.-1.,1.,1.);
     return p.xyz*(-z/p.z);
   }
   void main(){
     float z=depthAt(st);
     vec3 p=viewPoint(st,z), normal=normalize(cross(dFdx(p),dFdy(p)));
     vec3 col=texture2D(colorMap,st).rgb;
     float occlusion=0.;
     vec3 bloom=vec3(0.);
     vec2 dir=vec2(.83,.557);
     for(int i=0;i<12;i++){
       float t=(float(i)+1.)/12.;
       dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
       vec2 uv=st+dir*(t*.36*resolution.y/max(z,2.))/resolution;
       vec3 d=viewPoint(uv,depthAt(uv))-p;
       float dist=length(d);
       occlusion+=max(0.,dot(normal,d)/max(.0001,dist)-.13)*(1.-smoothstep(.04,.43,dist));
       vec3 bright=texture2D(colorMap,st+dir*(1.+t*t*14.)/resolution).rgb;
       bloom+=min(vec3(6.),max(bright-1.15,vec3(0.)))*(1.-.5*t);
     }
     col*=1.-min(.47,occlusion*.115);
     col+=bloom*.028;
     // Integrate exponential height fog along the camera ray.
     vec3 delta=mat3(camWorld)*p;
     float hy=delta.y*.55;
     float density=exp(-max(-1.,camWorld[3].y)*.55)*(abs(hy)<.001?1.:(1.-exp(-hy))/hy);
     float fog=1.-exp(-.012*length(delta)*density);
     col=mix(col,vec3(.57,.63,.61),min(.28,fog));
     col*=1.-.34*dot(st-.5,st-.5);
     gl_FragColor=vec4(col,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
      }),
    )
    pass.frustumCulled = false
  }
  target.setSize(size.x, size.y)
  renderer.setRenderTarget(target)
  renderer.render(scene, camera)
  renderer.setRenderTarget(null)
  renderer.render(pass, ortho)
}
