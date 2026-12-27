import * as T from "three";

const rotation = 1.18;

const panoramaLookup = `
  uniform sampler2D panorama;
  uniform float offset;
  vec3 sample360(vec3 r){
    vec2 coords=vec2((atan(r.z,r.x)+offset)/6.2831853,asin(clamp(r.y,-1.,1.))/3.14159265+.5);
    // Avoid a seam of low-detail pixels where the angle wraps.
    vec3 light=textureLod(panorama,coords,1.5).rgb;
    // The garden, not the distant field, fills reflections below the skyline.
    float leaves=.5+.5*sin(r.x*41.+3.*sin(r.z*23.))*sin(r.y*57.+r.z*31.);
    vec3 garden=mix(vec3(.018,.028,.012),vec3(.07,.095,.036),leaves);
    float skyline=.13+.05*sin(r.x*9.+r.z*7.)+.025*sin(r.x*31.-r.z*23.);
    return mix(garden,light,smoothstep(skyline-.035,skyline+.035,r.y));
  }`;
const worldVertex = `
  varying vec3 pos, face, pane;
  void main(){
    pane=position;
    pos=(modelMatrix*vec4(position,1.)).xyz;
    face=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  }`;

function water(sky: T.Texture, time: { value: number }) {
  return new T.ShaderMaterial({
    uniforms: { panorama: { value: sky }, offset: { value: rotation }, time },
    vertexShader: worldVertex,
    fragmentShader: `
      varying vec3 pos, face, pane;
      uniform float time;
      ${panoramaLookup}
      // Slopes of a few crossing wave trains at unrelated angles.
      vec2 slope(vec2 p){
        vec2 s=vec2(0.);
        float k=1.7,a=.016;
        vec2 d=vec2(.8,.6);
        for(int i=0;i<7;i++){
          float phase=dot(p,d)*k+time*sqrt(k)*1.5+1.4*sin(dot(p,d.yx)*k*.37);
          s+=d*k*a*cos(phase);
          d=mat2(-.737,.675,-.675,-.737)*d;
          k*=1.53; a*=.61;
        }
        return s;
      }
      void main(){
        vec3 ray=normalize(pos-cameraPosition);
        vec2 s=slope(pos.xz);
        vec3 n=normalize(vec3(-s.x,1.,-s.y));
        vec3 r=reflect(ray,n); r.y=abs(r.y);
        float fresnel=.02+.98*pow(1.-max(0.,dot(-ray,n)),5.);
        // Look through the surface to a tiled floor at 1.4 m.
        vec3 bent=refract(ray,n,.75);
        float depth=1.4;
        vec2 floorAt=pos.xz+bent.xz/max(.3,-bent.y)*depth;
        vec2 cell=abs(fract(floorAt*3.3)-.5);
        float fade=1./(1.+length(fwidth(floorAt))*30.);
        float grout=smoothstep(.44,.485,max(cell.x,cell.y))*fade;
        vec2 c=slope(floorAt*1.7+4.)*5.;
        float caustic=pow(clamp(1.-abs(c.x+c.y),0.,1.),5.);
        vec3 base=mix(vec3(.10,.42,.47),vec3(.17,.52,.55),grout)*(.78+.5*caustic);
        float thick=depth/max(.35,-bent.y);
        base*=exp(-vec3(.42,.075,.05)*thick);
        vec2 inset=vec2(5.4,2.71)-abs(pos.xz-vec2(0.,-15.15));
        base*=.62+.38*smoothstep(0.,.7,min(inset.x,inset.y));
        vec3 colour=mix(base,sample360(r),fresnel);
        vec3 sun=normalize(vec3(-15.,16.,12.));
        colour+=vec3(1.,.93,.8)*pow(max(0.,dot(r,sun)),420.)*2.;
        gl_FragColor=vec4(colour,1.);
        #include <colorspace_fragment>
      }`,
  });
}

// Trace into a plain furnished volume behind the glass. This gives every
// window real depth from outside without building the rooms before entry.
function glass(sky: T.Texture, side: number) {
  return new T.ShaderMaterial({
    uniforms: {
      panorama: { value: sky },
      offset: { value: rotation },
      side: { value: side },
    },
    vertexShader: worldVertex,
    fragmentShader: `
      varying vec3 pos, face, pane;
      uniform float side;
      ${panoramaLookup}
      void main(){
        vec3 ray=normalize(pos-cameraPosition);
        vec3 n=normalize(face);
        vec3 along=normalize(vec3(n.z,0.,-n.x)+vec3(1e-5,0.,0.));
        float upper=step(4.3,pos.y);
        float low=mix(.55,4.46,upper), high=mix(4.,7.76,upper);
        float s=dot(pos,along), ds=dot(ray,along), into=max(.05,-dot(ray,n));
        float room=floor(s/5.4+.5)*5.4;
        float back=4.3/into;
        float wall=((ds>0.?room+2.7:room-2.7)-s)/(abs(ds)<1e-4?1e-4:ds);
        float level=((ray.y>0.?high:low)-pos.y)/(abs(ray.y)<1e-4?1e-4:ray.y);
        float t=min(back,min(wall,level));
        vec3 hit=pos+ray*t;
        float deep=t*into, hs=dot(hit,along)-room, hy=hit.y-low;
        vec3 inside=vec3(.36,.33,.28);
        if(t==level) inside=ray.y>0.?vec3(.42,.41,.38):vec3(.40,.36,.30);
        else if(t==back){
          // A headboard or sofa line, a picture and an open doorway.
          float seat=step(abs(hs+.5),1.15)*step(hy,.95);
          float art=step(abs(hs+.5),.55)*step(abs(hy-1.75),.38);
          float door=step(abs(hs-1.8),.45)*step(hy,2.1);
          inside=mix(inside,vec3(.16,.13,.10),seat);
          inside=mix(inside,vec3(.10,.15,.15),art);
          inside=mix(inside,vec3(.05,.045,.04),door);
        }
        // Daylight falls away from the opening.
        inside*=.055+.42*exp(-deep*.72);
        // Sheer curtains gathered at the outer edge of the window.
        float gather=side*pane.x+.5;
        float drape=side==0.?0.:smoothstep(.70,.73,gather+.012*sin(pos.y*5.));
        float folds=.5+.5*sin(s*62.+1.3*sin(s*17.)+.3*sin(pos.y*2.));
        inside=mix(inside,vec3(.33,.31,.27)*(.38+.55*folds),drape*.9);
        // Slightly uneven panes bend the skyline.
        n=normalize(n+along*.006*sin(pos.y*2.3+s*1.7)+vec3(0.,.005*sin(s*3.1),0.));
        vec3 r=reflect(ray,n);
        float fresnel=.09+.91*pow(1.-max(0.,dot(-ray,n)),5.);
        vec3 colour=inside*vec3(.72,.80,.78)*(1.-fresnel)+sample360(r)*fresnel*1.25;
        gl_FragColor=vec4(colour,1.);
        #include <colorspace_fragment>
      }`,
  });
}

export function horizon(
  scene: T.Scene,
  pool?: T.Mesh<T.BufferGeometry, T.Material>,
  manager?: T.LoadingManager,
  onSky?: (sky: T.Texture) => void,
) {
  if (typeof document === "undefined") return;
  const clock = { value: 0 };
  const sky = skyDome(150);
  sky.renderOrder = 10;
  sky.raycast = () => {};
  sky.visible = false;
  scene.add(sky);
  sky.material.map = new T.TextureLoader(manager).load(
    "/coast/garden-sky.webp",
    (texture) => {
      texture.colorSpace = T.SRGBColorSpace;
      texture.wrapS = T.RepeatWrapping;
      sky.visible = true;
      const panes = [-1, 0, 1].map((side) => glass(texture, side));
      for (const group of scene.children) {
        if (group.name !== "exterior glazing") continue;
        for (const pane of group.children) {
          if (pane instanceof T.Mesh && pane.name === "pane") {
            pane.material.dispose();
            pane.material = panes[Math.sign(pane.position.x) + 1];
            pane.castShadow = false;
          }
        }
      }
      if (pool) {
        pool.material.dispose();
        pool.material = water(texture, clock);
      }
      onSky?.(texture);
    },
  );
  return {
    follow(camera: T.Camera, time: number) {
      sky.position.copy(camera.position);
      // Set the distant field and its trees behind our own planting.
      sky.position.y -= 20;
      clock.value = time;
    },
  };
}

function skyDome(radius: number, map: T.Texture | null = null) {
  const sky = new T.Mesh(
    new T.SphereGeometry(radius, 64, 32).scale(-1, 1, 1),
    new T.MeshBasicMaterial({
      map,
      fog: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  sky.rotation.y = rotation;
  return sky;
}

// Light surfaces from the same sky that appears behind and in the windows.
export function skyLight(renderer: T.WebGLRenderer, texture: T.Texture) {
  const studio = new T.Scene(),
    dome = skyDome(10, texture);
  // Offset the camera's blue cast in the open shade.
  dome.material.color.set("#fff0dd");
  studio.add(dome);
  // Sunlit sand and pale paving bounce warmer light than the source field.
  const floor = new T.Mesh(
    new T.CircleGeometry(9, 32).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: "#a89a7c", toneMapped: false }),
  );
  floor.position.y = -0.7;
  studio.add(floor);
  const generator = new T.PMREMGenerator(renderer);
  const target = generator.fromScene(studio, 0.03);
  generator.dispose();
  for (const item of [dome, floor]) {
    item.geometry.dispose();
    item.material.dispose();
  }
  return target;
}
