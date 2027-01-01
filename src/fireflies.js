import * as T from 'three'
import { elevation } from './forest.js'

// One camera-facing quad per glow and bright core. Animate both from the same
// seed on the GPU so the scene graph and transparent sorter see a single mesh.
export function fireflies(scene,glow,count){
  const quad=new T.PlaneGeometry()
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(quad.index)
  geometry.setAttribute('position',quad.attributes.position)
  geometry.setAttribute('uv',quad.attributes.uv)
  const centers=new Float32Array(count*4)
  for(let i=0;i<count;i++){
    const angle=i*7.86+Math.sin(i), d=1.7+11*(i*.618%1)
    const x=Math.cos(angle)*d,z=Math.sin(angle)*d
    centers.set([x,elevation(x,z)+.32+2.8*(i*.837%1),z,.055+.013*(i%6)],i*4)
  }
  geometry.setAttribute('centerSize',new T.InstancedBufferAttribute(centers,4,false,2))
  geometry.instanceCount=count*2
  const material=new T.ShaderMaterial({
    uniforms:{
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      clock:{value:0},glow:{value:glow},tint:{value:new T.Color(0xffcf60)}
    },
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:true,
    vertexShader:`
      uniform float clock;
      attribute vec4 centerSize;
      varying vec2 tex;
      varying float brightness;
      #include <fog_pars_vertex>
      void main(){
        float i=float(gl_InstanceID / 2);
        bool core=gl_InstanceID % 2 == 1;
        vec3 offset=vec3(.22*sin(.41*clock+i),.13*cos(.79*clock+i*3.1),.23*sin(.48*clock+i*4.));
        vec4 mvPosition=modelViewMatrix*vec4(centerSize.xyz+offset,1.);
        mvPosition.xy+=position.xy*centerSize.w*(core ? .24 : 1.);
        gl_Position=projectionMatrix*mvPosition;
        tex=uv;
        brightness=(.35+.34*sin(i+clock*(.8+mod(i,3.)*.38)))*(core ? 2. : 1.);
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform sampler2D glow;
      uniform vec3 tint;
      varying vec2 tex;
      varying float brightness;
      #include <fog_pars_fragment>
      void main(){
        gl_FragColor=texture2D(glow,tex)*vec4(tint,brightness);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
  const swarm=new T.Mesh(geometry,material)
  swarm.frustumCulled=false
  scene.add(swarm)
  return time=>{material.uniforms.clock.value=time}
}
