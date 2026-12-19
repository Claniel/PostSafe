// Faces of people in the photo.
import { findFaces } from '../core/faces.js';

export default {
  id: 'faces',
  label: 'Looking for faces',
  async run(ctx) {
    const boxes = await findFaces(ctx.analysis, ctx.scale);
    if (!boxes.length) return [];
    const n = boxes.length;
    return [{
      id: 'faces',
      group: 'people',
      severity: 'medium',
      title: n === 1 ? '1 face' : `${n} faces`,
      detail: 'Faces can be recognized by people who know them and by face-search websites. Hide anyone who did not agree to be posted.',
      regions: boxes.map((b) => ({ ...b, shape: 'ellipse' })),
      hideByDefault: true,
    }];
  },
};
