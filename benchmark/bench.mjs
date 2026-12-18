import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { withCodSpeed } from '@codspeed/tinybench-plugin';
import { Bench } from 'tinybench';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pauseable = require(path.resolve(__dirname, '..'));

const bufferAndReplay = () => {
  const ee = new EventEmitter();
  let count = 0;
  ee.on('data', () => {
    count++;
  });
  pauseable.pause(ee);
  for (let i = 0; i < 1000; i++) {
    ee.emit('data', i, 'payload');
  }
  pauseable.resume(ee);
  return count;
};

const groupPauseResumeClear = (n) => {
  const group = pauseable.createGroup();
  const noop = () => {};
  for (let i = 0; i < n; i++) {
    group.setTimeout(noop, 60000);
  }
  group.pause();
  group.resume();
  group.clear();
  return group.isDone();
};

const groupAddClear = (n) => {
  const group = pauseable.createGroup();
  const noop = () => {};
  for (let i = 0; i < n; i++) {
    group.setTimeout(noop, 60000);
  }
  group.clear();
  return group.isDone();
};

const pauseResumeCycles = () => {
  const ee = new EventEmitter();
  ee.on('tick', () => {});
  for (let i = 0; i < 500; i++) {
    pauseable.pause(ee);
    ee.emit('tick', i);
    pauseable.resume(ee);
  }
  return ee.paused;
};

const useCodSpeed = process.argv.includes('--codspeed');
const bench = useCodSpeed
  ? withCodSpeed(new Bench())
  : new Bench({ time: 200 });

bench.add('emitter: pause, buffer 1000 events, resume', bufferAndReplay);
bench.add('emitter: 500 pause/emit/resume cycles', pauseResumeCycles);
bench.add('group: 200 timers pause/resume/clear', () =>
  groupPauseResumeClear(200),
);
bench.add('group: 500 timers add + clear', () => groupAddClear(500));

bench.runSync();
console.table(bench.table());
