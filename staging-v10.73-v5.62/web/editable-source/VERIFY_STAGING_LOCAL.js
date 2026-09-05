const path = require('path');
const { spawnSync } = require('child_process');

const root = __dirname;
const tests = [
  'VERIFY_20260830_RELIABILITY.js',
  'VERIFY_V10_66.js',
  'VERIFY_V10_67.js',
  'VERIFY_V10_68_I18N.js',
  'VERIFY_V10_69_ORDER_STATE_MACHINE.js',
  'VERIFY_V10_70_TERMINAL_RULES.js',
  'VERIFY_V10_71_ORDER_ACTION_IDS.js',
  'VERIFY_V10_72_MODIFIER_USABILITY.js',
  'VERIFY_V10_73_REPEATABLE_MODIFIERS.js',
  'VERIFY_V10_74_CUSTOMER_CHANNEL.js',
  'VERIFY_V10_75_HOME_CARDS.js',
  'VERIFY_V10_77_CUSTOMER_ADMIN_I18N.js',
  'VERIFY_V10_78_CUSTOMER_THEME.js',
  'VERIFY_V10_79_COMPACT_CUSTOMER_ADMIN.js',
  'VERIFY_V10_80_ADMIN_DRAWER.js',
  'VERIFY_V10_81_DURABLE_SUBMISSIONS.js'
];

let failures = 0;
for (const test of tests) {
  console.log(`\n=== ${test} ===`);
  const result = spawnSync(process.execPath, [path.join(root, test)], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, CITY_CENTER_TEST_MODE: 'offline' }
  });
  if (result.status !== 0) {
    failures += 1;
    console.error(`RESULT ${test}: FAIL (${result.status})`);
  } else {
    console.log(`RESULT ${test}: PASS`);
  }
}

if (failures) {
  console.error(`\n${failures} Staging-local verification script(s) failed.`);
  process.exit(1);
}

console.log(`\nPASS: all ${tests.length} safe Staging-local verification scripts.`);
