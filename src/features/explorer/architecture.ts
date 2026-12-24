import * as T from 'three'
export function architecture(scene:T.Scene){
 const cube=new T.BoxGeometry(),materials=new Map<string,T.MeshStandardMaterial>()
 function box(color:string,x:number,y:number,z:number,w:number,h:number,d:number,parent:T.Object3D=scene){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:color==='#29454b'?0.2:0.85}))
 const mesh=new T.Mesh(cube,materials.get(color))
 mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh)
 return mesh
 }
 const white='#fff9ec',trim='#f0e6d5',black='#282523'
 box(trim,0,0.27,0,11,0.55,8.4)
 box(white,0,2.3,-0.8,11,3.6,6.8)
 box(white,-4,2.3,3.35,3,3.6,1.5)
 box(white,2.7,2.3,3.35,5.6,3.6,1.5)
 box(white,0,4.23,0,11.2,0.46,8.4)
 box(white,0.5,6.12,-0.92,10,3.4,6.36)
 box(trim,0.5,7.88,-0.92,10.55,0.24,6.9)
 box(white,0.5,8.08,-0.92,10.65,0.2,7)
 for(let i=0;i<3;i++)box(trim,-1.25,0.09+i*0.18,4.75-i*0.38,3.1,0.18,0.4)
