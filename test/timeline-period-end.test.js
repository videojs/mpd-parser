import QUnit from 'qunit';
import { parse } from '../src';

QUnit.module('mpd-parser - negative timeline repeats');

QUnit.test('a large presentation time offset does not remove a static period', function(assert) {
  const manifest = `<MPD xmlns="urn:mpeg:dash:schema:mpd:2011" type="static"
    mediaPresentationDuration="PT20S">
    <Period start="PT0S">
      <AdaptationSet mimeType="video/mp4">
        <SegmentTemplate timescale="1" presentationTimeOffset="100" media="c-$Time$.m4s">
          <SegmentTimeline><S t="100" d="5" r="-1"/></SegmentTimeline>
        </SegmentTemplate>
        <Representation id="c" bandwidth="1"/>
      </AdaptationSet>
    </Period>
  </MPD>`;
  const playlist = parse(manifest, { manifestUri: 'https://example.com/m.mpd' }).playlists[0];

  assert.deepEqual(playlist.segments.map(segment => segment.uri), [
    'c-100.m4s', 'c-105.m4s', 'c-110.m4s', 'c-115.m4s'
  ], 'all four segment URLs retain their media times');
  assert.deepEqual(playlist.segments.map(segment => segment.presentationTime), [
    0, 5, 10, 15
  ], 'presentation times remain relative to the period');
});

QUnit.test('each explicit period ends at its own duration', function(assert) {
  const adaptation = id => `<AdaptationSet mimeType="video/mp4">
    <SegmentTemplate timescale="1" media="${id}-$Time$.m4s">
      <SegmentTimeline><S t="0" d="5" r="-1"/></SegmentTimeline>
    </SegmentTemplate>
    <Representation id="${id}" bandwidth="1"/>
  </AdaptationSet>`;
  const manifest = `<MPD xmlns="urn:mpeg:dash:schema:mpd:2011" type="static"
    mediaPresentationDuration="PT20S">
    <Period start="PT0S" duration="PT10S">${adaptation('d')}</Period>
    <Period start="PT10S" duration="PT10S">${adaptation('e')}</Period>
  </MPD>`;
  const playlists = parse(manifest, { manifestUri: 'https://example.com/m.mpd' }).playlists;

  assert.deepEqual(playlists.map(playlist => playlist.segments.map(segment => segment.uri)), [
    ['d-0.m4s', 'd-5.m4s'], ['e-0.m4s', 'e-5.m4s']
  ], 'neither period requests segments past its end');
  assert.deepEqual(playlists.map(playlist => playlist.segments.map(segment => segment.presentationTime)), [
    [0, 5], [10, 15]
  ], 'presentation times include the respective period starts');
});
