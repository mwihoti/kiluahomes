import * as T from "three";

// Bare coral sand shows through on the road, the drive and in patches of lawn.
// The shader repeats this function so that grass blades stop where it does.
export function bare(x: number, z: number) {
  const ragged =
    0.5 * Math.sin(x * 0.9 + 1.7 * Math.sin(z * 0.37)) +
    0.32 * Math.sin(z * 1.3 + 2 * Math.sin(x * 0.61)) +
    0.18 * Math.sin(x * 3.1 + z * 2.3);
  const step = T.MathUtils.smoothstep;
  const road = 1 - step(Math.abs(z - 22) + ragged * 0.75, 3.9, 5.4);
  const drive =
    (1 - step(Math.abs(x) + ragged * 0.35, 3, 4.1)) * step(z, 10, 10.7);
  const verge = 0.62 * step(z + ragged, 11, 15);
  const patch =
    0.78 * step(ragged + 0.25 * Math.sin(x * 0.23 - z * 0.31), 0.42, 0.95);
  return Math.max(road, drive, patch, verge * (0.65 + 0.6 * ragged));
}

// Rough tufts that have survived between the footpaths of the building site.
export function rough(x: number, z: number) {
  const patchy =
    Math.sin(x * 0.55 + 1.4 * Math.sin(z * 0.43)) +
    0.7 * Math.sin(z * 0.81 + 1.9 * Math.sin(x * 0.37)) +
    0.3 * Math.sin(x * 2.7 - z * 3.1);
  const away = T.MathUtils.smoothstep(Math.hypot(x - 4, z + 2), 22, 34);
  return 1 - T.MathUtils.smoothstep(patchy + away * 2.4, 0.5, 1.3);
}

export function terrain(
  scene: T.Scene,
  manager?: T.LoadingManager,
  building = false,
) {
  const material = new T.MeshStandardMaterial({
    color: "#7d8450",
    roughness: 1,
    transparent: true,
  });
  const ground = new T.Mesh(
    new T.PlaneGeometry(190, 190).rotateX(-Math.PI / 2),
    material,
  );
  ground.position.y = -0.025;
  ground.receiveShadow = true;
  ground.renderOrder = -1;
  scene.add(ground);
  if (typeof document === "undefined") return;
  const loader = new T.TextureLoader(manager);
  const textures = ["grass", "sand"].map((name) => {
    const map = loader.load("/coast/" + name + ".webp");
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 8;
    return map;
  });
  material.addEventListener("dispose", () => {
    for (const map of textures) map.dispose();
  });
  if (building) material.defines = { ...material.defines, BUILDING: 1 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grassMap = { value: textures[0] };
    shader.uniforms.sandMap = { value: textures[1] };
    shader.vertexShader =
      "varying vec2 field;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nfield=position.xz;",
      );
    shader.fragmentShader =
      `varying vec2 field;
      uniform sampler2D grassMap, sandMap;
      float bare(vec2 p, float ragged){
        float road=1.-smoothstep(3.9,5.4,abs(p.y-22.)+ragged*.75);
        float drive=(1.-smoothstep(3.,4.1,abs(p.x)+ragged*.35))*smoothstep(10.,10.7,p.y);
        float verge=.62*smoothstep(11.,15.,p.y+ragged);
        float patches=.78*smoothstep(.42,.95,ragged+.25*sin(p.x*.23-p.y*.31));
        return max(max(road,drive),max(patches,verge*(.65+.6*ragged)));
      }
      ` +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
        float ragged=.5*sin(field.x*.9+1.7*sin(field.y*.37))
          +.32*sin(field.y*1.3+2.*sin(field.x*.61))+.18*sin(field.x*3.1+field.y*2.3);
        // Two rotated scales hide the repeat of each photograph.
        vec2 turned=mat2(.8,.6,-.6,.8)*field;
        vec3 turf=mix(texture2D(grassMap,field*.31).rgb,texture2D(grassMap,turned*.083).rgb,.45);
        vec3 dirt=mix(texture2D(sandMap,field*.29).rgb,texture2D(sandMap,turned*.097).rgb,.4);
        float grain=dot(dirt,vec3(.333));
        // Let stones and tufts break up the edge of each patch.
        float sand=bare(field,ragged);
        #ifdef BUILDING
          float patchy=sin(field.x*.55+1.4*sin(field.y*.43))
            +.7*sin(field.y*.81+1.9*sin(field.x*.37))+.3*sin(field.x*2.7-field.y*3.1);
          float away=smoothstep(22.,34.,length(field-vec2(4.,-2.)));
          sand=1.-smoothstep(.5,1.3,patchy+away*2.4);
          sand=max(sand,1.-smoothstep(3.9,5.4,abs(field.y-22.)+ragged*.75));
        #endif
        sand=smoothstep(.28,.72,sand+(grain-.2)*1.1-(turf.g-.1)*1.3);
        turf*=vec3(1.75,2.75,1.35)*(1.+.16*ragged);
        dirt=mix(dirt,vec3(grain),.12)*vec3(2.45,2.2,1.95);
        // Packed wheel tracks along the road and up to the gate.
        float tracks=smoothstep(.45,.1,abs(abs(field.y-22.)-.95))+
          smoothstep(17.,16.,field.y)*smoothstep(.4,.1,abs(abs(field.x)-.85));
        #ifdef BUILDING
          tracks=0.;
          turf*=vec3(.72,.66,.7);
          // Trodden grey spoil near the walls, warmer sand further out.
          dirt=mix(dirt,vec3(grain)*vec3(2.2,2.05,1.85),.55*(1.-smoothstep(4.,13.,length(field-vec2(4.,0.)))));
        #endif
        dirt*=1.+.13*min(1.,tracks);
        vec3 land=mix(turf,dirt,sand);
        #ifndef BUILDING
        // The canopy keeps the outer garden in shade.
        land*=1.-.5*smoothstep(19.,30.,length(field)+ragged*3.)*(1.-sand*.7);
        // Soft contact shade along the foot of the house and boundary wall.
        vec2 house=max(abs(field-vec2(0.,-2.1))-vec2(5.5,6.3),0.);
        land*=.6+.4*smoothstep(0.,1.3,length(house));
        land*=.72+.28*smoothstep(0.1,.7,abs(field.y-10.6)+step(abs(field.x),3.3));
        #endif
        diffuseColor.rgb=land;
        diffuseColor.a=1.-smoothstep(68.,92.,length(field));
        `,
      );
  };
}
