import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { rk4Step } from "./physics.js";
const $ = (id) => document.getElementById(id);
const stage = $("stage"),
  dial = $("scale"),
  ctx = dial.getContext("2d"),
  chart = $("signal").getContext("2d");
const tau = 2 * Math.PI,
  params = {},
  history = [],
  modes = document.querySelectorAll(".modes button");
let dirty = true;
let state,
  paused = matchMedia("(prefers-reduced-motion: reduce)").matches,
  last = 0,
  debt = 0,
  radius,
  x,
  y;
const presets = [
  [0, 0, 0.67],
  [0.62, 0.5, 0.67],
  [1.5, 0.5, 2 / 3],
];
const settings = [
  ["g", "Driving amplitude", 0],
  ["invQ", "Damping", 0],
  ["omegaD", "Drive frequency", 0.1],
];
function reset() {
  dirty = true;
  state = { theta: 1.08, omega: 0, t: 0 };
  history.length = 0;
  debt = 0;
}
settings.forEach(([key, name, min]) => {
  const label = document.createElement("label");
  label.innerHTML =
    name +
    '<output></output><input type="range" min="' +
    min +
    '" max="2" step=".001">';
  $("sliders").append(label);
  label.querySelector("input").oninput = (e) => {
    params[key] = +e.target.value;
    label.querySelector("output").value = params[key].toFixed(3);
    modes.forEach((b) => b.setAttribute("aria-pressed", false));
  };
});
modes.forEach(
  (b, i) =>
    (b.onclick = () => {
      settings.forEach(([key], j) => {
        const input = $("sliders").children[j].querySelector("input");
        input.value = presets[i][j];
        input.dispatchEvent(new Event("input"));
        params[key] = presets[i][j];
      });
      b.setAttribute("aria-pressed", true);
      reset();
    }),
);
modes[2].click();
$("reset").onclick = reset;
function playback() {
  $("play").textContent = paused ? "▶　Play" : "Ⅱ　Pause";
}
$("play").onclick = () => {
  paused = !paused;
  playback();
};
playback();
let drawModel;
if (document.createElement("canvas").getContext("webgl2")) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.append(renderer.domElement);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  camera.position.z = 5;
  scene.environment = new T.PMREMGenerator(renderer).fromScene(
    new RoomEnvironment(),
    0.04,
  ).texture;
  scene.environmentIntensity = 1.6;
  const arm = new T.Group();
  scene.add(arm);
  function part(geometry, color, metalness, roughness, y, z = 0) {
    const mesh = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({ color, metalness, roughness }),
    );
    mesh.position.set(0, y, z);
    arm.add(mesh);
    return mesh;
  }
  part(new T.CylinderGeometry(0.017, 0.017, 1, 32), 0xc7d6e2, 0.94, 0.21, -0.5);
  part(new T.SphereGeometry(0.139, 64, 48), 0xff922f, 0.87, 0.2, -1);
  part(
    new T.CylinderGeometry(0.038, 0.038, 0.065, 40),
    0xcc8335,
    0.86,
    0.2,
    -0.849,
  );
  part(
    new T.CylinderGeometry(0.074, 0.074, 0.1, 64),
    0x889399,
    0.95,
    0.23,
    0,
  ).rotation.x = Math.PI / 2;
  part(new T.TorusGeometry(0.053, 0.006, 16, 64), 0xffb455, 0.7, 0.2, 0, 0.055);
  part(new T.SphereGeometry(0.026, 32, 24), 0x373c40, 0.75, 0.28, 0, 0.049);
  const light = new T.DirectionalLight(0xffdeb2, 3);
  light.position.set(-2, 3, 2);
  scene.add(light);
  drawModel = () => {
    arm.rotation.z = state.theta;
    renderer.render(scene, camera);
  };
  new ResizeObserver(() => {
    renderer.setSize(stage.clientWidth, stage.clientHeight, false);
    camera.right = stage.clientWidth / 2 / radius;
    camera.left = -camera.right;
    camera.top = stage.clientHeight / 2 / radius;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
  }).observe(stage);
}
function resize() {
  dirty = true;
  x = stage.clientWidth / 2;
  y = stage.clientHeight / 2;
  radius = Math.min(x, y) * 0.76;
  dial.width = x * 4;
  dial.height = y * 4;
  ctx.setTransform(2, 0, 0, 2, 2 * x, 2 * y);
}
resize();
new ResizeObserver(resize).observe(stage);
function stroke(a, b, c, d, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(a, b);
  ctx.lineTo(c, d);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
function circle(a, b, r, color, fill = false) {
  ctx.beginPath();
  ctx.arc(a, b, r, 0, tau);
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  if (fill) ctx.fill();
  else ctx.stroke();
}
function render() {
  const r = radius;
  ctx.clearRect(-x, -y, x * 2, y * 2);
  for (let i = -Math.floor(x / 24); i <= x / 24; i++)
    for (let j = -Math.floor(y / 24); j <= y / 24; j++)
      circle(i * 24, j * 24, 0.85, "#ffffff21", true);
  for (const k of [0.5, 1, 1.14]) circle(0, 0, r * k, "#ffffff27");
  stroke(0, -r, 0, r, "#ffffff40");
  stroke(-r, 0, r, 0, "#ffffff30");
  ctx.textAlign = "center";
  ctx.font = "11px monospace";
  for (let i = 0; i < 180; i++) {
    const a = Math.sin((i * tau) / 180) * r,
      b = Math.cos((i * tau) / 180) * r,
      k = i % 15 ? 1.17 : 1.21;
    stroke(a * 1.14, b * 1.14, a * k, b * k, i % 15 ? "#778082" : "#f6c084");
    if (i % 15 === 0) {
      ctx.fillStyle = "#bec7c8";
      ctx.fillText(
        (i > 90 ? i * 2 - 360 : i * 2) + "°",
        a * 1.245,
        b * 1.245 + 4,
      );
    }
  }
  for (let i = Math.max(1, history.length - 135); i < history.length; i++) {
    const a = history[i - 1].theta,
      b = history[i].theta,
      f = 1 - (history.length - i) / 135;
    stroke(
      Math.sin(a) * r,
      Math.cos(a) * r,
      Math.sin(b) * r,
      Math.cos(b) * r,
      "rgba(255,169,74," + f * f + ")",
      1 + 4 * f,
    );
  }
  const u = r * Math.sin(state.theta),
    v = r * Math.cos(state.theta);
  const halo = ctx.createRadialGradient(u, v, 0, u, v, r * 0.38);
  halo.addColorStop(0, "#ff9a3077");
  halo.addColorStop(1, "#ff9a3000");
  circle(u, v, r * 0.38, halo, true);
  if (drawModel) drawModel();
  else {
    stroke(0, 0, u, v, "silver", 5);
    circle(0, 0, 9, "silver", true);
    circle(u, v, r * 0.14, "#ffa748", true);
  }
  $("angle").value =
    (
      (Math.atan2(Math.sin(state.theta), Math.cos(state.theta)) * 360) /
      tau
    ).toFixed(1) + "°";
  $("velocity").value = state.omega.toFixed(3);
  chart.clearRect(0, 0, 640, 190);
  chart.fillStyle = "#ffffff30";
  for (let i = 0; i < 640; i += 64) chart.fillRect(i, 0, 1, 190);
  chart.fillRect(0, 95, 640, 1);
  chart.beginPath();
  const scale = 85 / Math.max(2, ...history.map((s) => Math.abs(s.omega)));
  history.forEach((s) =>
    chart.lineTo(640 - ((state.t - s.t) * 640) / 12, 95 - s.omega * scale),
  );
  chart.strokeStyle = "#ffb469";
  chart.lineWidth = 3;
  chart.stroke();
}
function frame(now) {
  if (!paused) {
    debt += Math.min(0.1, (now - last) / 1000) * Number($("speed").value);
    while (debt >= 0.01) {
      state = rk4Step(state, params, 0.01);
      history.push(state);
      if (history.length > 1201) history.shift();
      debt -= 0.01;
    }
  }
  last = now;
  if (!paused || dirty) {
    render();
    dirty = false;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
