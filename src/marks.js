// Draws overlays (the repair crane circles) on a transparent layer above the game canvas. It only paints; it
// never reads input and never touches the game's own drawing.
(function (root) {
  const INSET = 34; // an off-screen mark is held this far inside the edge

  // Where a map tile lands on the screen. camera is in game pixels, rect is the canvas on the page.
  function project(point, camera, rect) {
    return {
      x: rect.left + (((point.x + 0.5) * camera.tileWidth - camera.x) * rect.width) / camera.width,
      y: rect.top + (((point.y + 0.5) * camera.tileHeight - camera.y) * rect.height) / camera.height,
    };
  }

  // Keep a point inside the rectangle; says whether it had to move it, and which way it points.
  function clamp(point, rect, inset = INSET) {
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = point.x - cx;
    const dy = point.y - cy;
    const reachX = rect.width / 2 - inset;
    const reachY = rect.height / 2 - inset;
    const shrink = Math.min(Math.abs(dx) > reachX ? reachX / Math.abs(dx) : 1, Math.abs(dy) > reachY ? reachY / Math.abs(dy) : 1);
    if (shrink >= 1) return { x: point.x, y: point.y, off: false, angle: 0 };
    return { x: cx + dx * shrink, y: cy + dy * shrink, off: true, angle: Math.atan2(dy, dx) };
  }

  function biggestCanvas(skip) {
    let best = null;
    let area = 0;
    for (const canvas of document.querySelectorAll("canvas")) {
      if (canvas === skip) continue;
      const box = canvas.getBoundingClientRect();
      if (box.width * box.height > area) {
        area = box.width * box.height;
        best = canvas;
      }
    }
    return best;
  }

  function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawLabel(ctx, text, x, y, colour) {
    ctx.font = '600 12px "SCI Oxanium", sans-serif';
    const width = Math.ceil(ctx.measureText(text).width) + 14;
    roundedRect(ctx, Math.round(x - width / 2), Math.round(y - 11), width, 22, 6);
    ctx.fillStyle = "rgba(13,16,18,.88)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = colour;
    ctx.stroke();
    ctx.fillStyle = "#f2f4f5";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y + 0.5);
  }

  // the reach of a base's cranes: one shape for both circles, so they do not darken where they meet
  function drawReach(ctx, reach, camera, rect, now) {
    const across = (rect.width / camera.width) * camera.tileWidth;
    const down = (rect.height / camera.height) * camera.tileHeight;
    const shape = new Path2D();
    let top = Infinity;
    let sum = 0;
    for (const crane of reach.centres) {
      const at = project(crane, camera, rect);
      shape.moveTo(at.x + root.SCIntel.cranes.REACH * across, at.y);
      shape.ellipse(at.x, at.y, root.SCIntel.cranes.REACH * across, root.SCIntel.cranes.REACH * down, 0, 0, Math.PI * 2);
      top = Math.min(top, at.y - root.SCIntel.cranes.REACH * down);
      sum += at.x;
    }
    const colour = reach.side === "mine" ? "94,207,150" : "138,168,255";
    ctx.fillStyle = `rgba(${colour},.13)`;
    ctx.fill(shape);
    ctx.setLineDash([9, 7]);
    ctx.lineDashOffset = -(now / 90) % 16;
    ctx.lineWidth = 2;
    ctx.strokeStyle = `rgba(${colour},.95)`;
    ctx.stroke(shape);
    ctx.setLineDash([]);
    for (const crane of reach.centres) {
      const at = project(crane, camera, rect);
      ctx.beginPath();
      ctx.arc(at.x, at.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${colour})`;
      ctx.fill();
      ctx.strokeStyle = "rgba(13,16,18,.9)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    const label = clamp({ x: sum / reach.centres.length, y: top - 14 }, rect, 16);
    if (!label.off) drawLabel(ctx, reach.label, label.x, label.y, `rgb(${colour})`);
  }

  // read() gives { camera, reach } for the map in view, or null while nothing should show
  function create(read) {
    const layer = document.createElement("canvas");
    layer.id = "sc-marks";
    layer.setAttribute("aria-hidden", "true");
    layer.style.cssText = "position:fixed;pointer-events:none;z-index:2147482000;display:none";
    let game = null;
    let found = 0;
    let busy = false;

    function frame() {
      requestAnimationFrame(frame);
      if (document.hidden) return;
      const now = Date.now();
      if (!game || !game.isConnected || now - found > 2000) {
        game = biggestCanvas(layer);
        found = now;
      }
      const state = game && read();
      const ctx = layer.getContext("2d");
      if (!state || !state.reach?.length) {
        // nothing to show: take the layer off the page, so there is nothing left to see
        if (layer.isConnected) {
          ctx.clearRect(0, 0, layer.width, layer.height);
          layer.remove();
        }
        busy = false;
        return;
      }
      if (!layer.isConnected) document.body.append(layer);
      const box = game.getBoundingClientRect();
      const ratio = root.devicePixelRatio || 1;
      const rect = { left: 0, top: 0, width: box.width, height: box.height };
      Object.assign(layer.style, { display: "block", left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
      if (layer.width !== Math.round(box.width * ratio) || layer.height !== Math.round(box.height * ratio)) {
        layer.width = Math.round(box.width * ratio);
        layer.height = Math.round(box.height * ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, box.width, box.height);
      for (const reach of state.reach) drawReach(ctx, reach, state.camera, rect, now);
      busy = true;
    }

    return { start: () => requestAnimationFrame(frame) };
  }

  const api = { create, project, clamp, drawReach };
  if (typeof module !== "undefined") module.exports = api;
  else root.SCIntel = Object.assign(root.SCIntel || {}, { marks: api });
})(globalThis);
