import {
  TURN,
  sumField,
  windingSides,
} from './induction-rotating-field-model.mjs';

const fieldColor = '#a6233d';
const guide = '#a4b9ad';
const loopOffset = 30;
const returnRadius = 138;
const returnAngle = (70 * Math.PI) / 180;
const returnX = returnRadius * Math.cos(returnAngle);
const returnY = returnRadius * Math.sin(returnAngle);
const fieldLoop = new Path2D();
fieldLoop.moveTo(loopOffset, -114);
fieldLoop.lineTo(loopOffset, 114);
fieldLoop.quadraticCurveTo(loopOffset, returnRadius, returnX, returnY);
fieldLoop.arc(0, 0, returnRadius, returnAngle, -returnAngle, true);
fieldLoop.quadraticCurveTo(loopOffset, -returnRadius, loopOffset, -114);
fieldLoop.closePath();

export function line(ctx, [startX, startY], [endX, endY], color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function circle(ctx, [x, y], radius, fill, stroke) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TURN);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

export function createTwoPoleStator(stator) {
  const center = [stator.canvas.width / 2, stator.canvas.height / 2];

  function statorPoint(direction, radius) {
    return [
      center[0] + radius * Math.cos(direction),
      center[1] - radius * Math.sin(direction),
    ];
  }

  function drawField(direction) {
    stator.save();
    stator.translate(...center);
    // The straight sections cross the bore from N to S.
    stator.rotate(-Math.PI / 2 - direction);
    stator.strokeStyle = fieldColor;
    stator.fillStyle = fieldColor;
    stator.lineWidth = 2.8;
    for (const side of [-1, 1]) {
      stator.save();
      stator.scale(side, 1);
      stator.setLineDash([9, 7]);
      stator.stroke(fieldLoop);
      stator.beginPath();
      stator.moveTo(loopOffset, 8);
      stator.lineTo(loopOffset - 7, -7);
      stator.lineTo(loopOffset, -2);
      stator.lineTo(loopOffset + 7, -7);
      stator.closePath();
      stator.fill();
      stator.restore();
    }
    stator.restore();

    stator.font = '700 29px Cambria, "Times New Roman", serif';
    stator.textAlign = 'center';
    stator.textBaseline = 'middle';
    stator.fillStyle = '#243784';
    stator.fillText('N', ...statorPoint(direction + Math.PI, 77));
    stator.fillText('S', ...statorPoint(direction, 77));
  }

  function drawMagnet(direction) {
    stator.save();
    stator.translate(...center);
    stator.rotate(-direction);
    stator.beginPath();
    stator.roundRect(-53, -18, 106, 36, 7);
    stator.save();
    stator.clip();
    stator.fillStyle = '#296384';
    stator.fillRect(-53, -18, 53, 36);
    stator.fillStyle = '#b53945';
    stator.fillRect(0, -18, 53, 36);
    stator.restore();
    stator.lineWidth = 1.5;
    stator.strokeStyle = '#384f57';
    stator.stroke();
    stator.restore();

    stator.font = '700 22px Cambria, "Times New Roman", serif';
    stator.fillStyle = '#fffefa';
    stator.fillText('S', ...statorPoint(direction + Math.PI, 27));
    stator.fillText('N', ...statorPoint(direction, 27));
  }

  return function drawStator(phases, currents, magnetLag = null) {
    stator.clearRect(0, 0, stator.canvas.width, stator.canvas.height);
    circle(stator, center, 148, '#dbe7dc', guide);
    circle(stator, center, 112, '#f9fbf5', guide);

    stator.save();
    stator.globalAlpha = 0.58;
    stator.setLineDash([4, 6]);
    for (const phase of phases) {
      line(
        stator,
        statorPoint(phase.angle + Math.PI, 148),
        statorPoint(phase.angle, 148),
        phase.color,
        1.5,
      );
    }
    stator.restore();

    const fieldX = sumField(0, currents);
    const fieldY = sumField(Math.PI / 2, currents);
    const direction = Math.atan2(fieldY, fieldX);
    drawField(direction);
    if (magnetLag !== null) drawMagnet(direction - magnetLag);

    stator.font = '600 16px "Segoe UI", "Microsoft YaHei", sans-serif';
    stator.textAlign = 'center';
    stator.textBaseline = 'middle';
    for (const [index, phase] of phases.entries()) {
      for (const side of windingSides(phase.angle, currents[index])) {
        const point = statorPoint(side.angle, 130);
        const [x, y] = point;
        circle(stator, point, 11, '#fffefa', phase.color);
        if (side.current > 0.015) circle(stator, point, 3.7, phase.color);
        if (side.current < -0.015) {
          line(stator, [x - 4, y - 4], [x + 4, y + 4], phase.color, 2);
          line(stator, [x - 4, y + 4], [x + 4, y - 4], phase.color, 2);
        }
      }
      stator.fillStyle = phase.color;
      stator.fillText(
        phase.label ?? `${phase.name} 相轴`,
        ...statorPoint(phase.angle, 176),
      );
    }
  };
}
