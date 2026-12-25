import * as T from 'three'
import {OrbitControls} from './vendor/OrbitControls.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {RoomEnvironment} from './vendor/RoomEnvironment.js'

export async function show(box,bytes){
 const manager=new T.LoadingManager()
 manager.setURLModifier(url=>{if(!/^(blob:|data:)/.test(url))throw Error('缺少内嵌纹理');return url})
 const gltf=await new GLTFLoader(manager).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.002,800)
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.14
 const canvas=renderer.domElement
 box.prepend(canvas)
 const controls=new OrbitControls(camera,canvas)
 controls.enableDamping=true;controls.dampingFactor=.12;controls.autoRotateSpeed=1.6;controls.minDistance=.32;controls.maxDistance=26
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
 const environment=pmrem.fromScene(room,.04)
 scene.environment=environment.texture;scene.environmentIntensity=.84
 pmrem.dispose();room.dispose?.()
 const object=gltf.scene
 const root=new T.Group()
 root.add(object);scene.add(root)
 const bounds=new T.Box3().setFromObject(root),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3())
 root.scale.setScalar(2/Math.max(size.x,size.y,size.z,.0001))
 root.position.copy(center).multiplyScalar(-root.scale.x)
 const mat=new Set()
 root.traverse(x=>{if(x.isMesh){for(const m of [x.material].flat())mat.add(m)}})
 const light=new T.DirectionalLight(0xfff3df,1.35);light.position.set(3,4,2);scene.add(light)
 const hemi=new T.HemisphereLight(0xfff9ef,0xe2e6ff,.5);scene.add(hemi)
 const resize=()=>{const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}
 const observer=new ResizeObserver(resize);observer.observe(box);resize()
 const reset=()=>{camera.position.set(2.35,1.66,3.28).multiplyScalar(Math.max(1,1/camera.aspect));controls.target.set(0,0,0);controls.update()}
 reset()
 const button=id=>box.querySelector('#'+id)
 let tone=0
 button('reset').onclick=reset
 button('turn').onclick=e=>{controls.autoRotate=e.currentTarget.classList.toggle('on')}
 button('wire').onclick=e=>{const value=e.currentTarget.classList.toggle('on');mat.forEach(m=>{m.wireframe=value})}
 button('sun').onclick=e=>{
  tone=(tone+1)%3;light.position.x=[3,-3,2][tone];light.color.set([0xfff3df,0xffb669,0x91cfff][tone]);light.intensity=tone===0?1.35:3.25
  scene.environmentIntensity=tone===0?.84:.48;box.style.background=['#ebede9','#ece1d2','#29323d'][tone]
  box.querySelector('.name').style.color=tone===2?'#fff':'#20231f';e.currentTarget.classList.toggle('on',tone!==0)
 }
 renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera)})
 return {dispose(){
  renderer.setAnimationLoop(null);observer.disconnect();controls.dispose()
  root.traverse(x=>{if(x.geometry)x.geometry.dispose()})
  for(const m of mat){for(const v of Object.values(m))if(v?.isTexture){v.image?.close?.();v.dispose()}m.dispose()}
  environment.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove()
 }}
}
