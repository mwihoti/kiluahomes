import * as T from "three";

const rotation = 1.18;

// Use the same panorama for the horizon, window panes and pool. Sampling it
// directly avoids a second, high-resolution cube map and extra render passes.
function reflection(sky: T.Texture, water: boolean) {
  return new T.ShaderMaterial({
    uniforms: { panorama: { value: sky }, offset: { value: rotation } },
    defines: water ? { WATER: 1 } : {},
    vertexShader: `
      varying vec3 pos, face;
      void main(){
        pos=(modelMatrix*vec4(position,1.)).xyz;
        face=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader: `
      varying vec3 pos, face;
      uniform sampler2D panorama;
      uniform float offset;
      void main(){
        vec3 ray=normalize(pos-cameraPosition);
        vec3 n=normalize(face);
        #ifdef WATER
          vec2 p=pos.xz;
          float wave=sin(17.*p.y+2.*sin(p.x*3.1))+cos(13.*p.x-6.*p.y);
          float ripple=sin(31.*p.x+wave*2.)+sin(39.*p.y+wave*2.);
          n=normalize(n+vec3(wave*.068,0.,ripple*.087));
        #endif
        vec3 r=reflect(ray,n);
        vec2 coords=vec2((atan(r.z,r.x)+offset)/6.2831853,asin(clamp(r.y,-1.,1.))/3.14159265+.5);
        vec3 light=texture2D(panorama,coords).rgb;
        float fresnel=pow(1.-max(0.,dot(-ray,n)),4.);
        #ifdef WATER
          vec3 colour=mix(vec3(.018,.36,.39)*(1.+.067*wave+.05*ripple),light,.22+.7*fresnel);
          colour+=.23*smoothstep(1.73,2.,ripple);
        #else
          vec3 colour=vec3(.012,.025,.034)+light*vec3(.25,.35,.44)*(.63+.8*fresnel);
        #endif
        gl_FragColor=vec4(colour,1.);
        #include <colorspace_fragment>
      }`,
  });
}

export function horizon(
  scene: T.Scene,
  pool: T.Mesh<T.BufferGeometry, T.Material>,
  manager?: T.LoadingManager,
) {
  if (typeof document === "undefined") return;
  const sky = new T.Mesh(
    new T.SphereGeometry(150, 64, 32).scale(-1, 1, 1),
    new T.MeshBasicMaterial({ fog: false, depthWrite: false }),
  );
  sky.rotation.y = rotation;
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
      const glass = reflection(texture, false);
      for (const group of scene.children) {
        if (group.name !== "exterior glazing") continue;
        for (const pane of group.children) {
          if (pane instanceof T.Mesh && pane.name === "pane") {
            pane.material.dispose();
            pane.material = glass;
          }
        }
      }
      pool.material.dispose();
      pool.material = reflection(texture, true);
    },
  );
  return sky;
}
