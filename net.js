'use strict';
/* Online play. Two layers:
   Rollback — both machines run the same duel; the other side's buttons are guessed until they arrive, then corrected.
   Link     — carries small messages between the two players: public MQTT relays (any two networks, no login),
              a direct WebRTC channel when it can connect, and Claude's own room when the game is opened as an artifact. */
class Rollback {
  constructor(side, S, send, sim = SIM) { Object.assign(this, { side, S, send, sim, DELAY: 3, MAX: 45, f: 0, inp: [[], []], snap: new Map(), rlast: -1, ack: -1, dirty: Infinity, adv: 0, padv: 0, wait: 0, shown: [] }); for (let i = 0; i < this.DELAY; i++) this.inp[side][i] = 0 }
  get(p, f) { const a = this.inp[p]; if (a[f] !== undefined) return a[f]; const m = this.sim; return this.rlast >= 0 ? a[this.rlast] & (m.L | m.R | m.G) : 0 }
  /* one 60th of a second. Returns the events to show, or null while waiting for the other side */
  tick(bits) {
    const { side, sim } = this;
    const lead = (this.adv - this.padv) / 2; if (lead > 1.2 && ++this.wait % 6 === 0) { this.flush(); return null }
    if (this.f - this.rlast > this.MAX) { this.flush(); return null }
    if (this.inp[side][this.f + this.DELAY] === undefined) this.inp[side][this.f + this.DELAY] = bits;
    const out = [];
    if (this.dirty < this.f) { const to = this.f; this.f = this.dirty; this.S = sim.clone(this.snap.get(this.f)); while (this.f < to) this.one(out) }
    this.dirty = Infinity; this.one(out);
    if (this.f % 2 === 0) this.flush();
    return out.filter(e => { if (this.f - e.t > 24 || this.shown.some(s => s.k === e.k && s.i === e.i && Math.abs(s.t - e.t) < 14)) return false; this.shown.push(e); if (this.shown.length > 30) this.shown.shift(); return true });
  }
  one(out) { this.snap.set(this.f, this.sim.clone(this.S)); this.snap.delete(this.f - 90); this.sim.step(this.S, this.get(0, this.f), this.get(1, this.f)); this.f++; for (const e of this.S.ev) out.push({ ...e, t: this.f }) }
  /* everything up to this frame can no longer change */
  get sure() { return Math.min(this.rlast + 1, this.dirty) }
  flush() { const a = this.inp[this.side], from = Math.max(0, this.ack + 1, a.length - 100); this.send({ k: 'i', f: from, b: a.slice(from), a: this.rlast, d: this.f - this.rlast }) }
  receive(m) {
    if (!Array.isArray(m.b) || !Number.isInteger(m.f) || m.f < 0) return;
    const a = this.inp[1 - this.side]; if (Number.isInteger(m.a)) this.ack = Math.max(this.ack, Math.min(m.a, this.inp[this.side].length - 1)); this.padv = +m.d || 0;
    for (let i = 0; i < m.b.length && i < 200; i++) { const f = m.f + i, v = m.b[i] & 31; if (f !== this.rlast + 1) continue; const guess = this.get(1 - this.side, f); a[f] = v; this.rlast = f; if (f < this.f && guess !== v) this.dirty = Math.min(this.dirty, f) }
    this.adv = this.f - this.rlast;
  }
}

const RELAYS = [['wss://broker.emqx.io:8084/mqtt'], ['wss://broker.hivemq.com:8884/mqtt'], ['wss://public.cloud.shiftr.io/mqtt', 'public', 'public']];
const TE = typeof TextEncoder !== 'undefined' && new TextEncoder(), TD = typeof TextDecoder !== 'undefined' && new TextDecoder();
/* just enough MQTT 3.1.1 (QoS 0) for a relay */
function relay(url, user, pw, sub, onText, onUp) {
  let ws, up = false, dead = false, ping, retry, buf = new Uint8Array(0);
  const str = s => { const b = TE.encode(s); return [b.length >> 8, b.length & 255, ...b] };
  const pack = (h, b) => { const l = []; let n = b.length; do { let d = n % 128; n = n >> 7; if (n) d |= 128; l.push(d) } while (n); return new Uint8Array([h, ...l, ...b]) };
  const raw = b => { try { ws.readyState === 1 && ws.send(b) } catch (e) {} };
  const down = () => { up = false; clearInterval(ping); if (!dead) retry = setTimeout(open, 2500) };
  function open() {
    if (dead) return; buf = new Uint8Array(0); try { ws = new WebSocket(url, 'mqtt') } catch (e) { return } ws.binaryType = 'arraybuffer';
    ws.onopen = () => raw(pack(0x10, [...str('MQTT'), 4, user ? 0xC2 : 2, 0, 30, ...str('hk' + Math.random().toString(36).slice(2, 12)), ...(user ? [...str(user), ...str(pw)] : [])]));
    ws.onclose = down; ws.onerror = () => {};
    ws.onmessage = e => {
      const n = new Uint8Array(e.data), j = new Uint8Array(buf.length + n.length); j.set(buf); j.set(n, buf.length); buf = j;
      for (;;) {
        if (buf.length < 2) return; let len = 0, m = 1, p = 1, b; do { if (p >= buf.length) return; b = buf[p++]; len += (b & 127) * m; m *= 128 } while (b & 128 && p < 5); if (buf.length < p + len) return;
        const type = buf[0] >> 4, body = buf.slice(p, p + len); buf = buf.slice(p + len);
        if (type === 2) { if (body[1]) { ws.close(); return } raw(pack(0x82, [0, 1, ...str(sub), 0])); clearInterval(ping); ping = setInterval(() => raw(new Uint8Array([0xC0, 0])), 15000) }
        else if (type === 9) { up = true; onUp() }
        else if (type === 3) { const tl = (body[0] << 8) | body[1]; onText(TD.decode(body.slice(2 + tl))) }
      }
    };
  }
  open();
  return { get up() { return up }, kick() { if (up) { up = false; try { ws.close() } catch (e) {} } }, send(topic, t) { if (up) raw(pack(0x30, [...str(topic), ...TE.encode(t)])) }, close() { dead = true; clearTimeout(retry); clearInterval(ping); try { ws.close() } catch (e) {} } };
}
let roomP; const claudeRoom = () => roomP || (roomP = (async () => { try { if (window.claude && window.claude.use) return await window.claude.use('room') } catch (e) {} return null })());

class Link {
  constructor(code, id, onmsg) {
    Object.assign(this, { code, id, onmsg, dead: false, rtc: null, dc: null, room: null, seen: new Map(), ups: 0, far: null, early: [], gotSdp: false });
    const base = 'hyakki-zantocho/11/' + code + '/', got = t => { if (t.length > 6000) return; try { this.take(JSON.parse(t)) } catch (e) {} };
    this.topic = base + id; this.relays = RELAYS.map(([u, a, b]) => relay(u, a, b, base + '+', got, () => { this.ups++ }));
    claudeRoom().then(async r => { if (!r || this.dead) return; try { const m = await r.join('g8-' + code); if (this.dead) return m.leave(); this.room = m; m.onPeers(c => { for (const p of c.peers) if (!p.sameTab) for (const k in p.presence) { const v = p.presence[k], key = p.peer + k; if (v && this.seen.get(key) !== v) { this.seen.set(key, v); this.take(v) } } }) } catch (e) {} });
  }
  get up() { return !!this.room || this.relays.some(r => r.up) }
  get direct() { return !!this.dc && this.dc.readyState === 'open' }
  take(m) { if (this.dead || !m || typeof m !== 'object' || typeof m.id !== 'string' || m.id === this.id || m.to && m.to !== this.id) return; if (m.k === 'sdp' || m.k === 'ice') { if (!this.rtc) { if (this.early.length < 60) this.early.push(m) } else if (m.id === this.far) this.signal(m); return } this.onmsg(m) }
  send(m) {
    if (this.dead) return; m = { ...m, id: this.id }; const t = JSON.stringify(m);
    if (this.direct && m.k === 'i') { try { this.dc.send(t); return } catch (e) {} }
    for (const r of this.relays) r.send(this.topic, t);
    if (this.room && m.k !== 'sdp' && m.k !== 'ice') this.room.presence({ [m.k]: m }).catch(() => {});
  }
  /* nobody found for a while: a relay can look fine and still pass nothing on, so dial it again */
  redial() { this.relays.forEach(r => r.kick()) }
  /* try for a direct line; the relays keep working whether or not it opens */
  goDirect(far, caller) {
    this.far = far; if (this.rtc || typeof RTCPeerConnection === 'undefined') return;
    try {
      const pc = this.rtc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }), wire = dc => { this.dc = dc; dc.onmessage = e => { try { this.take(JSON.parse(e.data)) } catch (x) {} } };
      pc.onicecandidate = e => e.candidate && this.send({ k: 'ice', to: far, c: e.candidate.toJSON() }); pc.ondatachannel = e => wire(e.channel); this.ice = [];
      for (const m of this.early.splice(0)) if (m.id === far) this.signal(m);
      if (caller) { wire(pc.createDataChannel('d', { ordered: false, maxRetransmits: 0 })); pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => this.send({ k: 'sdp', to: far, s: pc.localDescription.toJSON() })).catch(() => {}) }
    } catch (e) { this.rtc = null }
  }
  async signal(m) {
    const pc = this.rtc;
    try {
      if (m.k === 'sdp') { if (this.gotSdp || !m.s) return; this.gotSdp = true; await pc.setRemoteDescription(m.s); for (const c of this.ice.splice(0)) await pc.addIceCandidate(c); if (m.s.type === 'offer') { await pc.setLocalDescription(await pc.createAnswer()); this.send({ k: 'sdp', to: this.far, s: pc.localDescription.toJSON() }) } }
      else if (pc.remoteDescription) await pc.addIceCandidate(m.c); else this.ice.push(m.c);
    } catch (e) {}
  }
  close() { if (this.dead) return; this.send({ k: 'bye' }); this.dead = true; setTimeout(() => { this.relays.forEach(r => r.close()); try { this.dc && this.dc.close(); this.rtc && this.rtc.close() } catch (e) {} if (this.room) this.room.leave().catch(() => {}) }, 200) }
}
if (typeof module !== 'undefined') module.exports = { Rollback };
