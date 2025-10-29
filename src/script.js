import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import * as dat from 'lil-gui'
import CANNON, { Cylinder } from 'cannon'


/**
 * Debug
 */
const gui = new dat.GUI()



/**
 * Base
 */
// Canvas
const canvas = document.querySelector('canvas.webgl')

// Scene
const scene = new THREE.Scene()

/**
 * Sounds
 */
const hitSound = new Audio('/sounds/hit.mp3')
const playHitSound = (collision) => {
    const impactStrength = collision.contact.getImpactVelocityAlongNormal()
    if(impactStrength > 1.5)
    {
        hitSound.currentTime = 0
        hitSound.play()
    }
}

/**
 * Textures
 */
const textureLoader = new THREE.TextureLoader()
const cubeTextureLoader = new THREE.CubeTextureLoader()

const environmentMapTexture = cubeTextureLoader.load([
    '/textures/environmentMaps/0/px.png',
    '/textures/environmentMaps/0/nx.png',
    '/textures/environmentMaps/0/py.png',
    '/textures/environmentMaps/0/ny.png',
    '/textures/environmentMaps/0/pz.png',
    '/textures/environmentMaps/0/nz.png'
])

/**
 * Physics
 */
const world = new CANNON.World()
world.gravity.set(0, -9.82, 0)

// Default material

//Physics Material
const concreteMaterial = new CANNON.Material('concrete')
const plasticMaterial = new CANNON.Material('plastic')

const contactMaterial = new CANNON.ContactMaterial(
    concreteMaterial,
    plasticMaterial,
    {
        friction: 0.1,
        restitution: 0.7
    }
)
world.addContactMaterial(contactMaterial)

// Floor


/**
 * Utils
 */
//Create ring
const Ring = new THREE.Group();

const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 5),
    new THREE.MeshStandardMaterial({ color: '#8d8c8c'})
);
pole.position.set(9.5, 2.5, 0)

const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 2.5, 3),
    new THREE.MeshStandardMaterial({ color: '#615f5f'})
)
board.position.set(9.35, 4, 0)

const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.1, 32, 32, Math.PI * 2),
    new THREE.MeshStandardMaterial({ color: '#f33232'})
)
ring.position.set(8.5, 3.5, 0)
ring.rotation.x = Math.PI * 0.5
scene.add(pole, board, ring)

//Ring physics
const hoopBody = new CANNON.Body({
    mass: 0,
    material: concreteMaterial
});

const poleShape = new CANNON.Cylinder(0.2, 0.2, 5, 10);
hoopBody.addShape(
    poleShape,
    new CANNON.Vec3(9.5, 2.5, 0)
);

const boardShape = new CANNON.Box(new CANNON.Vec3(0.13 / 2, 2.5 / 2, 3 / 2));
hoopBody.addShape(
    boardShape,
    new CANNON.Vec3(9.35, 4, 0)
);

const rimRadius = 0.7;
const rimThickness = 0.1;
const numSegments = 8;
const rimSegmentShape = new CANNON.Box(new CANNON.Vec3(rimThickness / 2, rimThickness / 2, 0.5)); // Long and thin
const rimCenter = new CANNON.Vec3(8.5, 3.5, 0);

for (let i = 0; i < numSegments; i++) {
    const angle = (i / numSegments) * Math.PI * 2;

    const x = rimCenter.x - Math.cos(angle) * rimRadius;
    const y = rimCenter.y + Math.sin(angle) * rimRadius;
    
    const x_offset = rimCenter.x - Math.cos(angle) * rimRadius;
    const z_offset = rimCenter.z - Math.sin(angle) * rimRadius;

    const segmentPosition = new CANNON.Vec3(x_offset, rimCenter.y, z_offset);
    const segmentQuaternion = new CANNON.Quaternion();
    segmentQuaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), -angle);
    hoopBody.addShape(
        rimSegmentShape,
        segmentPosition,
        segmentQuaternion
    );
}
world.addBody(hoopBody);

const sphereGeometry = new THREE.SphereGeometry(0.5, 32, 32)
const sphereMaterial = new THREE.MeshStandardMaterial({
    metalness: 0.3,
    roughness: 0.4,
    envMap: environmentMapTexture,
    envMapIntensity: 0.5
})

const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial)
sphere.castShadow = true               
scene.add(sphere)

//Sphere Physics
const sphereShape =new CANNON.Sphere(0.5)
const sphereBody = new CANNON.Body({
    mass: 1,
    position: new CANNON.Vec3(-8, 3, 0),
    shape: sphereShape,
    material: plasticMaterial
})
sphereBody.addEventListener('collide', playHitSound)
world.addBody(sphereBody)
sphereBody.applyLocalForce(
    new CANNON.Vec3(515, 600, 0),
    new CANNON.Vec3(0, 0, 0)
)



// Create box
const boxGeometry = new THREE.BoxGeometry(1, 1, 1)
const boxMaterial = new THREE.MeshStandardMaterial({
    metalness: 0.3,
    roughness: 0.4,
    envMap: environmentMapTexture,
    envMapIntensity: 0.5
})


/**
 * Floor
 */
const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 10),
    new THREE.MeshStandardMaterial({
        color: '#777777',
        metalness: 0.3,
        roughness: 0.4,
        envMap: environmentMapTexture,
        envMapIntensity: 0.5
    })
)
floor.receiveShadow = true
floor.rotation.x = - Math.PI * 0.5
floor.position.y = 0
scene.add(floor)

//Floor Physics
const floorShape = new CANNON.Plane()
const floorBody = new CANNON.Body({
    mass: 0,
    shape: floorShape,
    material: concreteMaterial
})
world.addBody(floorBody)

floorBody.quaternion.setFromAxisAngle(
    new CANNON.Vec3(-1, 0, 0),
    Math.PI * 0.5
)

/**
 * Lights
 */
const ambientLight = new THREE.AmbientLight(0xffffff, 0.7)
scene.add(ambientLight)

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.2)
directionalLight.castShadow = true
directionalLight.shadow.mapSize.set(1024, 1024)
directionalLight.shadow.camera.far = 15
directionalLight.shadow.camera.left = - 7
directionalLight.shadow.camera.top = 7
directionalLight.shadow.camera.right = 7
directionalLight.shadow.camera.bottom = - 7
directionalLight.position.set(5, 5, 5)
scene.add(directionalLight)

/**
 * Sizes
 */
const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
}

window.addEventListener('resize', () =>
{
    // Update sizes
    sizes.width = window.innerWidth
    sizes.height = window.innerHeight

    // Update camera
    camera.aspect = sizes.width / sizes.height
    camera.updateProjectionMatrix()

    // Update renderer
    renderer.setSize(sizes.width, sizes.height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

/**
 * Camera
 */
// Base camera
const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 100)
camera.position.set(-3, 6, 13)
scene.add(camera)

// Controls
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({
    canvas: canvas
})
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

/**
 * Animate
 */
const clock = new THREE.Clock()
let oldElapsedTime = 0

const tick = () =>
{
    const elapsedTime = clock.getElapsedTime()
    const deltaTime = elapsedTime - oldElapsedTime
    oldElapsedTime = elapsedTime

    // Update physics
    world.step(1/ 60, deltaTime, 1)
    sphere.position.copy(sphereBody.position)

    // Update controls
    controls.update()

    // Render
    renderer.render(scene, camera)

    // Call tick again on the next frame
    window.requestAnimationFrame(tick)
}

tick()