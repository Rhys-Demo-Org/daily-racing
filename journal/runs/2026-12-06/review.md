## Review

Reviewers: R1 ok, R2 ok, R3 ok, R4 ok, R5 ok.
1 findings, 0 verified, 1 dropped; 0 fixes kept after the gates.

### R5-1 · major · dropped

`src/input/gamepad.ts`:52: The rewritten readGamepads loop now filters pads inline (`if (!p || !p.connected || p.mapping !== 'standard') continue;`). No test runs a list where a skipped slot (a null or a disconnected pad) comes before a connected standard pad, and no test uses a disconnected pad at all. So if this line were changed to `break` or `return IDLE`, or the `!p.connected` check were dropped, every test and gate would still pass, even though the cleanup must not change behaviour.

Verifier (none): This is a test-coverage gap for hypothetical future mutations, not a defect. The rewritten loop behaves exactly like main for null slots, disconnected pads and multi-pad merges, so no test can fail on this branch because of a real problem.
