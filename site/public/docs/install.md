# Install

Tesso copies accessible Fusor components and a plain CSS token file into your app. You own and edit that code. There is no `tesso build` step.

Node 20 or newer. Fusor 0.1.7 or newer. The app stays Node-free until you opt in. Registry components need `tesso-ui` 0.5.0.

```
npm install --save-dev tesso-ui
npx tesso-ui init
npx tesso-ui add button
fusor dev
```

`npx tesso-ui` and `tesso` run the same binary. After init, link the stylesheets from [Wiring](/docs/wiring).
