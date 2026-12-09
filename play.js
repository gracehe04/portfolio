// Small things to play with at each stop. Trying one stamps that stop's ticket.
import * as THREE from 'three';

// One entry per stop: the nudge shown while you are there, and the picture on its stamp.
const touch = matchMedia('(hover: none)').matches;
const STAMPS = {
  About: {
    hint: 'tap the windmill or grass',
    art: '<circle cx="32" cy="27" r="3"/><path d="m32 27-13-13 5-4 11 13M32 27l13-13 4 5-13 11M32 27l13 13-5 4-11-13M32 27 19 40l-4-5 13-11M28 34l-4 20h16l-4-20"/>',
  },
  Experience: {
    hint: 'tap the sky',
    art: '<path d="M32 6v7M23 13h18M23 47h18M32 47v10M26 57h12"/><ellipse cx="32" cy="30" rx="17" ry="17"/><path d="M32 13c-10 8-10 26 0 34 10-8 10-26 0-34"/>',
  },
  Projects: {
    hint: 'tap the plane, the birds or the sky',
    art: '<path d="M10 36h44L42 47l-7 13-7-12Z"/><path d="M32 36V22"/><circle cx="32" cy="16" r="11"/>',
  },
  Contact: {
    hint: touch ? 'tap the water' : 'move your cursor to lead the fish',
    art: '<path d="M18 32c9-17 30-17 38 0-8 17-29 17-38 0L7 21v22l11-11"/><circle cx="45" cy="29" r="2.5"/>',
  },
};

const stampArt = (name) => `<svg viewBox="0 0 64 64" aria-hidden="true">${STAMPS[name].art}</svg><b>${name}</b>`;

export function setUpPlay({ camera, cards, worlds, stops, track }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const earned = new Set();
  let here = -1;

  const nudge = document.createElement('p');
  nudge.id = 'nudge';
  document.body.append(nudge);

  const makeStamp = (name) => {
    const mark = document.createElement('span');
    mark.className = 'stamp-mark';
    mark.setAttribute('role', 'img');
    mark.setAttribute('aria-label', `${name} stamp`);
    mark.innerHTML = stampArt(name);
    return mark;
  };
  // The farewell shows all four stops: the train passes through every one on the way there.
  const recap = document.createElement('span');
  recap.className = 'recap';
  recap.innerHTML = '<span class="recap-title">where you visited today</span>';
  const row = document.createElement('span');
  row.className = 'collected';
  row.append(...cards.map((card) => makeStamp(card.dataset.stop)));
  recap.append(row);
  document.getElementById('thanks').append(recap);

  function earn(i) {
    const name = cards[i].dataset.stop;
    if (earned.has(name)) return;
    earned.add(name);
    const ticket = cards[i].querySelector('.ticket');
    ticket.classList.add('earned');
    ticket.append(makeStamp(name));
  }

  // Fish swim to wherever the pointer is over open water.
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const point = new THREE.Vector3();
  let calling = 0;
  const callFish = (event) => {
    const world = worlds[here];
    if (!world?.follow) return;
    if (event.target.closest('.card, nav, a, button, .radio')) return world.follow(null);
    pointer.set((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
    raycaster.setFromCamera(pointer, camera);
    plane.constant = -(track.getPointAt(stops[here]).z + 3); // just in front of the train
    if (!raycaster.ray.intersectPlane(plane, point)) return;
    world.follow(point);
    clearTimeout(calling);
    calling = setTimeout(() => world.follow(null), 5000); // then they wander off again
  };
  addEventListener('pointermove', callFish);
  addEventListener('pointerdown', callFish);

  // The action under a pointer event, if the current stop has one there.
  function actionAt(event) {
    if (here < 0 || !worlds[here].find || event.target.closest('.card, nav, a, button, .radio')) return null;
    pointer.set((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
    raycaster.setFromCamera(pointer, camera);
    return worlds[here].find(raycaster);
  }

  addEventListener('click', (event) => {
    const act = actionAt(event);
    if (!act) return;
    act();
    earn(here);
  });
  let waiting = false;
  addEventListener('pointermove', (event) => {
    if (waiting || event.pointerType === 'touch') return;
    waiting = true;
    requestAnimationFrame(() => {
      waiting = false;
      document.body.style.cursor = actionAt(event) ? 'pointer' : '';
    });
  });

  // Tells each world where the open space beside its card begins.
  function layout() {
    cards.forEach((card, i) => {
      if (!worlds[i].layout) return;
      const camZ = Math.max(42, 44 / camera.aspect) + track.getPointAt(stops[i]).z;
      const spread = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
      // turns a screen position into a world x, at depth z
      const toX = (px, z) => ((px - innerWidth / 2) / (innerWidth / 2)) * spread * (camZ - z);
      worlds[i].layout(toX, card.getBoundingClientRect().right);
    });
  }
  addEventListener('resize', layout);

  return {
    layout,
    update(progress) {
      here = stops.findIndex((u) => Math.abs(progress - u) < 0.07);
      const name = here < 0 ? '' : cards[here].dataset.stop;
      if (here >= 0 && worlds[here].gathered?.()) earn(here);
      const wanted = STAMPS[name]?.hint ?? ''; // stays up for as long as you are at the stop
      if (wanted) nudge.textContent = wanted;
      nudge.classList.toggle('show', Boolean(wanted));
    },
  };
}
