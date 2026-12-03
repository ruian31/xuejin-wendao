import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { constrainTideChannel, createTideStory, thirdEndingLine, tideGustAt, tideLandmarks } from '../src/story/tide-story.js';

test('a high tide blocks the west channel while the east lane stays open', () => {
  const left = new Vector3(-7, 0, -80);
  constrainTideChannel(left, -78.9, .38, false);
  assert.equal(left.z, -79);
  left.z = -80;
  constrainTideChannel(left, -78.9, .38, true);
  assert.equal(left.z, -80);
  const right = new Vector3(7, 0, -80);
  constrainTideChannel(right, -78.9, .38, false);
  assert.equal(right.z, -80);
  const center = new Vector3(0, 0, -84.9);
  constrainTideChannel(center, -85.1, .38, true);
  assert.equal(center.z, -85);
});

test('the wind bell quiets an imminent gust until its quiet interval ends', () => {
  assert.equal(tideGustAt(3.7, 0), 1);
  assert.equal(tideGustAt(3.7, 9), 0);
  assert.equal(tideGustAt(1, 0), 0);
});

test('the drift letter is returned once for the salt charm and inherits the old ending', () => {
  const state = { phase: 'tide-arrival', ending: 'rest', enemiesLeft: 0 };
  const remembered = [];
  let spoken;
  const story = createTideStory(state, {
    remember: (clue) => remembered.push(clue),
    speak: (_, line) => { spoken = line; },
    converse: ([, line]) => { spoken = line; },
    signal() {},
    restore() {},
  });
  story.interact(story.prompt(tideLandmarks.trailhead).id);
  assert.match(spoken, /留给他们一盏灯/);
  story.interact(story.prompt(tideLandmarks.letter).id);
  story.interact(story.prompt(tideLandmarks.keeper).id);
  assert.equal(story.prompt(tideLandmarks.keeper), null);
  assert.equal(state.tideWard, true);
  assert.deepEqual(remembered, ['tideFork', 'tideLetter', 'tideWard']);
  assert.notEqual(thirdEndingLine('rest'), thirdEndingLine('carry'));
});
