import QUnit from 'qunit';
import { parseByTimeline } from '../../src/segment/timelineTimeParser';

QUnit.module('timelineTimeParser');

[
  {
    name: 'includes the presentation time offset in the period end',
    attributes: { sourceDuration: 20, presentationTimeOffset: 100 },
    timeline: [{ t: 100, d: 5, r: -1 }],
    expected: [100, 105, 110, 115]
  }, {
    name: 'uses the period duration instead of the full presentation duration',
    attributes: { sourceDuration: 20, periodDuration: 10 },
    timeline: [{ t: 0, d: 5, r: -1 }],
    expected: [0, 5]
  }, {
    name: 'combines the period duration and offset in timescale units',
    attributes: {
      sourceDuration: 60,
      periodDuration: 10,
      presentationTimeOffset: 100000,
      timescale: 1000,
      periodStart: 30
    },
    timeline: [{ t: 100000, d: 4000, r: -1 }],
    expected: [100000, 104000, 108000]
  }, {
    name: 'uses a known period duration without an MPD duration',
    attributes: { periodDuration: 10 },
    timeline: [{ t: 0, d: 5, r: -1 }],
    expected: [0, 5]
  }, {
    name: 'keeps an explicit zero duration rather than falling back to the MPD duration',
    attributes: { sourceDuration: 20, periodDuration: 0 },
    timeline: [{ t: 0, d: 5, r: -1 }],
    expected: []
  }, {
    name: 'continues after preceding entries on the sample timeline',
    attributes: { periodDuration: 12, presentationTimeOffset: 100 },
    timeline: [{ t: 100, d: 2, r: 1 }, { d: 3, r: -1 }],
    expected: [100, 102, 104, 107, 110]
  }, {
    name: 'still bounds a non-final negative repeat by the next S time',
    attributes: { periodDuration: 20, presentationTimeOffset: 100 },
    timeline: [{ t: 100, d: 5, r: -1 }, { t: 110, d: 5 }],
    expected: [100, 105, 110]
  }, {
    name: 'does not change explicit positive repeat counts',
    attributes: { periodDuration: 20, presentationTimeOffset: 100 },
    timeline: [{ t: 100, d: 5, r: 1 }],
    expected: [100, 105]
  }
].forEach(({ name, attributes, timeline, expected }) => {
  QUnit.test(name, function(assert) {
    const segments = parseByTimeline(Object.assign({
      type: 'static',
      periodStart: 0,
      startNumber: 7
    }, attributes), timeline);

    assert.deepEqual(segments.map(segment => segment.time), expected, 'sample timeline times');
    assert.deepEqual(
      segments.map(segment => segment.number),
      expected.map((time, index) => 7 + index),
      'segment numbers remain consecutive'
    );
  });
});
