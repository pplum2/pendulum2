# Driven pendulum

Run `python3 -m http.server 8000` here and open http://localhost:8000. Three.js r170 loads from jsDelivr. A canvas fallback supports browsers without WebGL 2.

The physical view advances the dimensionless driven pendulum with RK4 at a fixed step of 0.01. Angles wrap at ±180°. Velocity is in radians per simulation time unit. The graph rescales vertically. Presets reset the motion, while sliders adjust the running experiment. The chaotic preset uses a drive frequency of exactly 2/3.

Open Analysis tools for the original independent simulator, data generator, phase plots and Poincaré section. These tools have their own parameters.
