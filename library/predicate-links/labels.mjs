// Internal manual calibration labels, frozen before implementing inferMechanisms.
// One-based positions in cohort.mjs, using sorted SHA-256(summary) only.
// P = connected purpose, prerequisite/tradeoff, and stated result.
// Q = related activity but missing a link, X = different mechanism or background.
// No selectors or judgments are imported by the browser module.
export const reference={
  construct:{
    sha:'122f4d13a7cb8c93004a28751feac8b26cdb63c3b9da49aacc12ea5c5939c9a6',
    P:[4,11,19,20,27,34,36,52,61,62,64],
    Q:[2,7,14,17,18,25,28,29,30,32,38,39,40,44,48,56,59,63,65,66]},
  expedition:{
    sha:'1589dd40b866fde3a1fdb0119d2db76092360370755fd7fe4848a5e2e01ccd92',
    P:[13,15,17,20,24,29,43,47,55],
    Q:[3,6,7,8,10,16,19,21,31,37,41,44,46,49,50,52,56,57,58]},
  deduce:{
    sha:'6e74aa1ab421523f404b85b3c46cdc3dead238ca2a978e2f1e40737313c82745',
    P:[24,37,38,43,48,50],
    Q:[1,5,6,8,10,11,15,16,17,23,25,27,28,29,30,31,33,36,40,41,42,45,52,54,55,56]},
  dispatch:{
    sha:'25cec7dec0074ac4d94310a7247122b6e67f8c6ce6bf878c8978e4caf8154a28',
    P:[27,29,47,55,58,70],
    Q:[1,3,5,9,12,13,26,38,43,44,45,49,50,53,56,57,63,66]}
}
