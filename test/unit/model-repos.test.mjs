// Tier-1 unit test for the operator model-configuration policy
// (app/ui/src/lib/modelRepos.js): parsing the operator's comma-separated
// VITE_MODEL_REPO, labelling entries for the sidebar, resolving a `?model=`
// link to one of them by closest match, and normalising the two
// VITE_DIARIZATION_*_FILE settings.
//
// Worth pinning tightly because every failure here is SILENT: picking the wrong
// repo still produces a fluent transcript from a real model, so nothing in the
// UI or the console says the visitor got the model they did not ask for.
// Built with Claude Code.

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MODEL_REPO,
  parseModelRepos,
  shortRepoLabel,
  matchModelRepo,
  migrateRepoId,
  diarizationFileName,
  repoPickerLabel,
  isExperimentalRepo,
} from '../../app/ui/src/lib/modelRepos.js';
import { ULTIMED_MODEL_REPO, ULTIMED_V2_1_REPO } from '../../app/src/defaultRepos.js';

const BASE = 'Olicorne/parakeet-tdt-0.6b-v3-optimized-onnx';
const ULTIMED = 'Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v1-onnx';
const ULTIMED_V2 = 'Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2-onnx';
const ULTIMED_V2_1 = 'Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2.1-onnx';
// Experimental by name (-experimental-onnx), unlike both UltiMed ultra builds.
const REDUX_UM = 'Olicorne/parakeet-tdt-0.6b-v3-redux-UltiMed-v2-experimental-onnx';
const BOTH = [BASE, ULTIMED];

describe('parseModelRepos', () => {
  test('a single repo id still parses (the historical value)', () => {
    assert.deepEqual(parseModelRepos(BASE), [BASE]);
  });

  test('splits a comma-separated list and keeps the configured order', () => {
    assert.deepEqual(parseModelRepos(`${BASE},${ULTIMED}`), BOTH);
    assert.deepEqual(parseModelRepos(`${ULTIMED},${BASE}`), [ULTIMED, BASE]);
  });

  test('moves experimental repos (redux-UltiMed) to the end, keeping the rest in order', () => {
    assert.deepEqual(parseModelRepos(`${REDUX_UM},${BASE},${ULTIMED}`), [BASE, ULTIMED, REDUX_UM]);
    assert.deepEqual(parseModelRepos(REDUX_UM), [REDUX_UM]);
  });

  test('UltiMed v1 and v2.1 keep the configured order (neither is experimental)', () => {
    assert.deepEqual(parseModelRepos(`${ULTIMED_V2_1},${BASE},${ULTIMED}`), [ULTIMED_V2_1, BASE, ULTIMED]);
  });

  test('tolerates whitespace, blank entries and a trailing comma', () => {
    assert.deepEqual(parseModelRepos(`  ${BASE} , , ${ULTIMED} ,`), BOTH);
  });

  test('drops duplicates, keeping the first occurrence', () => {
    assert.deepEqual(parseModelRepos(`${BASE},${ULTIMED},${BASE}`), BOTH);
  });

  test('drops malformed entries rather than offering a option that 404s', () => {
    assert.deepEqual(parseModelRepos(`${BASE},not-a-repo,owner/`), [BASE]);
    assert.deepEqual(parseModelRepos(`${BASE},../etc/passwd`), [BASE]);
    assert.deepEqual(parseModelRepos(`${BASE},a/b/c`), [BASE]);
  });

  test('falls back to the built-in default when nothing usable is configured', () => {
    for (const raw of [undefined, null, '', '   ', ',,', 'garbage']) {
      assert.deepEqual(parseModelRepos(raw), [DEFAULT_MODEL_REPO], `for ${JSON.stringify(raw)}`);
    }
  });
});

describe('shortRepoLabel', () => {
  test('strips owner, shared model stem and the -onnx suffix', () => {
    assert.equal(shortRepoLabel(BASE), 'optimized');
    assert.equal(shortRepoLabel(ULTIMED), 'ultra-UltiMed-v1');
  });

  test('keeps the product casing intact', () => {
    // Lowercasing would make the picker read as a typo of the real name.
    assert.equal(shortRepoLabel(ULTIMED), 'ultra-UltiMed-v1');
  });

  test('falls back to the bare repo name when stripping would leave nothing', () => {
    // Upstream's repo is the stem and nothing else, so there is no
    // distinguishing part to show: keep the whole name over an empty label.
    assert.equal(shortRepoLabel('istupakov/parakeet-tdt-0.6b-v3-onnx'), 'parakeet-tdt-0.6b-v3-onnx');
  });

  test('leaves an unrelated repo name alone apart from the owner', () => {
    assert.equal(shortRepoLabel('owner/whisper-large'), 'whisper-large');
  });

  test('never returns an empty label', () => {
    for (const id of ['owner/parakeet-tdt-0.6b-v3-onnx', 'owner/x', 'bare']) {
      assert.ok(shortRepoLabel(id).length > 0, `empty label for ${id}`);
    }
  });
});

describe('matchModelRepo', () => {
  test('the documented example: ?model=ultimed picks the UltiMed repo', () => {
    assert.equal(matchModelRepo('ultimed', BOTH), ULTIMED);
  });

  test('matching is case-insensitive', () => {
    for (const q of ['UltiMed', 'ULTIMED', 'uLtImEd']) {
      assert.equal(matchModelRepo(q, BOTH), ULTIMED);
    }
  });

  test('an exact repo id matches', () => {
    assert.equal(matchModelRepo(ULTIMED, BOTH), ULTIMED);
    assert.equal(matchModelRepo(BASE, BOTH), BASE);
  });

  test('the bare repo name matches', () => {
    assert.equal(matchModelRepo('parakeet-tdt-0.6b-v3-ultra-UltiMed-v1-onnx', BOTH), ULTIMED);
  });

  test('a label prefix matches', () => {
    assert.equal(matchModelRepo('ulti', BOTH), ULTIMED);
    assert.equal(matchModelRepo('opti', BOTH), BASE);
  });

  test('a substring anywhere in the id matches', () => {
    assert.equal(matchModelRepo('optimized-onnx', BOTH), BASE);
  });

  test('surrounding whitespace is tolerated', () => {
    assert.equal(matchModelRepo('  ultimed  ', BOTH), ULTIMED);
  });

  test('an unknown value matches nothing', () => {
    assert.equal(matchModelRepo('whisper', BOTH), null);
    assert.equal(matchModelRepo('v4', BOTH), null);
  });

  test('empty/absent input matches nothing', () => {
    for (const q of [undefined, null, '', '   ']) {
      assert.equal(matchModelRepo(q, BOTH), null);
    }
  });

  test('an ambiguous query resolves to nothing rather than a coin flip', () => {
    // 'parakeet' is a substring of BOTH ids and a prefix of neither label, so
    // no tier yields a single candidate. Guessing here would silently load a
    // model the link author did not mean.
    assert.equal(matchModelRepo('parakeet', BOTH), null);
    assert.equal(matchModelRepo('olicorne', BOTH), null);
  });

  test('a query ambiguous at one tier can still resolve at a stricter one', () => {
    // 'optimized' is an exact label for BASE and merely a substring for the
    // decoy, so the exact-label tier settles it.
    const withDecoy = [BASE, 'Olicorne/parakeet-tdt-0.6b-v3-optimized-experimental-onnx'];
    assert.equal(matchModelRepo('optimized', withDecoy), BASE);
  });

  test('the four-repo deployment: ultra, redux and ultimed each resolve, "ult" does not', () => {
    // The reference deployment's list. 'ultra' and 'UltiMed' share the prefix
    // 'ult', so the documented links only work because each is an exact label.
    const ULTRA = 'Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx';
    const REDUX = 'Olicorne/parakeet-tdt-0.6b-v3-redux-onnx';
    const four = [BASE, ULTIMED, ULTRA, REDUX];
    assert.equal(matchModelRepo('ultra', four), ULTRA);
    assert.equal(matchModelRepo('redux', four), REDUX);
    assert.equal(matchModelRepo('ultimed', four), ULTIMED);
    assert.equal(matchModelRepo('ult', four), null);
  });

  test('with redux-UltiMed-experimental offered too, only the full label picks the finetune', () => {
    // Regression: the med-mode preset queried "ultimed", which is merely a
    // substring of both UltiMed repo ids, so this list made it ambiguous
    // (null) and ?mode=med silently kept the current model.
    const ULTRA = 'Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx';
    const REDUX = 'Olicorne/parakeet-tdt-0.6b-v3-redux-onnx';
    const five = [ULTRA, ULTIMED, REDUX, REDUX_UM, BASE];
    assert.equal(matchModelRepo('ultimed', five), null);
    assert.equal(matchModelRepo('ultra-ultimed', five), ULTIMED);
    assert.equal(matchModelRepo('redux-ultimed', five), REDUX_UM);
    assert.equal(matchModelRepo('ultra', five), ULTRA);
    assert.equal(matchModelRepo('redux', five), REDUX);
  });

  test('with UltiMed v1 and v2.1 both offered, only the versioned labels pick one', () => {
    // The medical-mode preset queries 'ultra-ultimed-v1', the exact short label
    // of v1, so the exact-label tier settles it even though 'ultimed' and
    // 'ultra-ultimed' match both versions (and redux-UltiMed).
    const ULTRA = 'Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx';
    const list = parseModelRepos(`${ULTRA},${ULTIMED_V2_1},${ULTIMED},${REDUX_UM}`);
    assert.equal(matchModelRepo('ultra-ultimed-v1', list), ULTIMED);
    assert.equal(matchModelRepo('ultra-ultimed-v2.1', list), ULTIMED_V2_1);
    assert.equal(matchModelRepo('ultra-ultimed', list), null);
    assert.equal(matchModelRepo('ultimed', list), null);
    assert.equal(matchModelRepo('ultra', list), ULTRA);
  });

  test('an empty repo list matches nothing', () => {
    assert.equal(matchModelRepo('ultimed', []), null);
    assert.equal(matchModelRepo('ultimed', null), null);
  });
});

describe('diarizationFileName', () => {
  const SEG = 'model.onnx';
  const EMB = '3dspeaker_speech_campplus_sv_zh_en_16k-common_advanced.onnx';

  test('a plain filename, the documented form, is passed through untouched', () => {
    assert.equal(diarizationFileName(SEG, SEG), SEG);
    assert.equal(diarizationFileName(EMB, SEG), EMB);
  });

  test('a full mirror path is reduced to its filename', () => {
    // The bug this guards: docker/.env carried
    // VITE_DIARIZATION_SEG_FILE=/fallback_models/csukuangfj/speaker-embedding-models/model.onnx
    // because the value LOOKS like a path. It is joined under the repo prefix,
    // so the whole string was appended and every request 404'd. The mirror
    // answers the SPA index page for an unknown path, so nothing raised: the
    // loader concluded the mirror did not carry these models and went to
    // huggingface.co, which is exactly what self-hosting was meant to avoid.
    assert.equal(
      diarizationFileName('/fallback_models/csukuangfj/speaker-embedding-models/model.onnx', 'FALLBACK'),
      SEG,
    );
    assert.equal(diarizationFileName('csukuangfj/speaker-embedding-models/' + EMB, 'FALLBACK'), EMB);
    // A Windows-style path an operator might paste from a local checkout.
    assert.equal(diarizationFileName('C:\\models\\csukuangfj\\model.onnx', 'FALLBACK'), SEG);
  });

  test('surrounding whitespace, which an env file makes easy to leave, is stripped', () => {
    assert.equal(diarizationFileName('  model.onnx  ', 'FALLBACK'), SEG);
  });

  test('a value that names no file at all falls back to the built-in default', () => {
    // Unset, blank, and directory-only all mean "the operator said nothing
    // usable", and the default is the only answer that keeps diarization
    // working rather than requesting a URL ending in a slash.
    assert.equal(diarizationFileName(undefined, SEG), SEG);
    assert.equal(diarizationFileName(null, SEG), SEG);
    assert.equal(diarizationFileName('', SEG), SEG);
    assert.equal(diarizationFileName('   ', SEG), SEG);
    assert.equal(diarizationFileName('csukuangfj/speaker-embedding-models/', SEG), SEG);
    // Not a string at all: config plumbing hands over whatever it was given.
    assert.equal(diarizationFileName(42, SEG), SEG);
  });
});

describe('migrateRepoId', () => {
  const PRE_V2 = 'Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-onnx';
  const PRE_ULTRA = 'Olicorne/parakeet-tdt-0.6b-v3-UltiMed-onnx';

  test('maps the pre-rename UltiMed ids to their current ids', () => {
    assert.equal(migrateRepoId(PRE_ULTRA), ULTIMED);
    assert.equal(migrateRepoId('Olicorne/parakeet-tdt-0.6b-v3-redux-UltiMed-onnx'),
      'Olicorne/parakeet-tdt-0.6b-v3-redux-UltiMed-v2-experimental-onnx');
    assert.equal(migrateRepoId('Olicorne/parakeet-tdt-0.6b-v3-redux-UltiMed-experimental-onnx'),
      'Olicorne/parakeet-tdt-0.6b-v3-redux-UltiMed-v2-experimental-onnx');
  });

  test('both v1-era UltiMed ids map to UltiMed v1, the explicit v2.1 id does not', () => {
    // The hub renamed -ultra-UltiMed-onnx to -ultra-UltiMed-v1-onnx when v2
    // shipped. Neither old id named a version, so a saved pick, an old link or
    // an operator env holding one means "the UltiMed model": v1 again since
    // 2026-11-23, when v2 measured worse, and still v1 after v2.1 shipped as
    // an alternative on 2026-12-07 (owner decision).
    assert.equal(ULTIMED, ULTIMED_MODEL_REPO);
    assert.equal(ULTIMED_V2_1, ULTIMED_V2_1_REPO);
    assert.equal(migrateRepoId(PRE_V2), ULTIMED);
    assert.equal(migrateRepoId(PRE_ULTRA), ULTIMED);
    assert.equal(migrateRepoId(ULTIMED_V2_1), ULTIMED_V2_1);
  });

  test('the v2 id maps to v2.1, the repo it was renamed to', () => {
    // The hub renamed -ultra-UltiMed-v2-onnx to -ultra-UltiMed-v2.1-onnx when
    // the v2.1 retrain replaced v2: a saved v2 pick, link or env entry loads
    // v2.1, a normal pick, so it keeps its place in the configured order.
    assert.equal(migrateRepoId(ULTIMED_V2), ULTIMED_V2_1);
    assert.deepEqual(parseModelRepos(`${ULTIMED_V2},${BASE},${ULTIMED}`), [ULTIMED_V2_1, BASE, ULTIMED]);
    assert.deepEqual(parseModelRepos(`${BASE},${ULTIMED_V2},${ULTIMED_V2_1}`), [BASE, ULTIMED_V2_1]);
    assert.equal(matchModelRepo(ULTIMED_V2, [BASE, ULTIMED, ULTIMED_V2_1]), ULTIMED_V2_1);
    assert.equal(matchModelRepo('ultra-ultimed-v2', [BASE, ULTIMED, ULTIMED_V2_1]), ULTIMED_V2_1);
  });

  test('a VITE_MODEL_REPO still listing a v1-era id offers v1, without a duplicate', () => {
    assert.deepEqual(parseModelRepos(`${BASE},${PRE_V2}`), BOTH);
    assert.deepEqual(parseModelRepos(`${BASE},${PRE_V2},${PRE_ULTRA},${ULTIMED}`), BOTH);
  });

  test('an old ?model= link naming a v1-era id, or the ultra-ultimed slug, still resolves to v1', () => {
    assert.equal(matchModelRepo(PRE_V2, BOTH), ULTIMED);
    assert.equal(matchModelRepo(PRE_ULTRA, BOTH), ULTIMED);
    assert.equal(matchModelRepo('ultra-ultimed', BOTH), ULTIMED);
    assert.equal(shortRepoLabel(ULTIMED), 'ultra-UltiMed-v1');
  });

  test('leaves every other value alone', () => {
    for (const id of [ULTIMED, ULTIMED_V2_1, REDUX_UM, BASE, 'owner/x', null, undefined]) assert.equal(migrateRepoId(id), id);
  });
});

describe('repoPickerLabel', () => {
  test('marks only experimental repos', () => {
    assert.equal(repoPickerLabel(REDUX_UM, 'experimental'), 'redux-UltiMed-v2-experimental (experimental)');
    assert.equal(repoPickerLabel(ULTIMED, 'experimental'), 'ultra-UltiMed-v1');
    assert.equal(repoPickerLabel(ULTIMED_V2_1, 'experimental'), 'ultra-UltiMed-v2.1');
  });
});

describe('isExperimentalRepo', () => {
  test('is decided by the -experimental-onnx name suffix', () => {
    assert.equal(isExperimentalRepo(REDUX_UM), true);
    assert.equal(isExperimentalRepo('owner/some-model-experimental-onnx'), true);
    // UltiMed v2.1 was experimental until 2026-12-07: now a normal pick.
    for (const id of [ULTIMED, ULTIMED_V2_1, BASE, DEFAULT_MODEL_REPO, 'owner/experimental-onnx-but-not-suffix', null, undefined]) {
      assert.equal(isExperimentalRepo(id), false, `for ${id}`);
    }
  });
});
