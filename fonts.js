// Signs are painted onto canvases, so wait (briefly) for the font before drawing them.
await Promise.race([
  document.fonts.load('700 40px Nunito').catch(() => {}),
  new Promise((resolve) => setTimeout(resolve, 1500)),
]);
