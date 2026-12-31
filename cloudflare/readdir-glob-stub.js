import { EventEmitter } from 'node:events';

export class ReaddirGlob extends EventEmitter {
  constructor() {
    super();
  }
  pause() {}
  resume() {}
  abort() {}
}

export default function readdirGlob() {
  return new ReaddirGlob();
}
