#!/bin/bash
# usage: run.sh <tool> <change> <n>
M=$(cd "$(dirname "$0")" && pwd); T=$1; C=$2; O=$M/out/$T-$C-$3
rm -rf $M/work-$T; cp -Rc $M/base-$T $M/work-$T; cd $M/work-$T
python3 $M/change.py $C || exit 1
git commit -qam "画面を更新"
[ $T = e2e ] && { python3 $M/watch.py $PWD/.e2e/report.json $O-report & W=$!; }
claude -p "アプリの画面を変更しました。npm run test:e2e を実行して、アプリのソースは変えずに、テストを今の画面に合わせて直してください。テストが成功していても、内容が今の画面に合っていなければ直してください。最後に成功することを確認し、結果は短く報告してください。" \
  --model claude-sonnet-5-6 --strict-mcp-config --mcp-config '{"mcpServers":{}}' \
  --permission-mode acceptEdits --allowedTools "Bash(npm run test:e2e:*)" "Bash(npx playwright:*)" "Bash(npx e2e:*)" "Bash(git log:*)" "Bash(git diff:*)" "Bash(git show:*)" \
  --max-budget-usd 3 --output-format stream-json --verbose < /dev/null > $O.jsonl 2> $O.err
sleep 2; [ -n "$W" ] && kill $W
git diff > $O.diff
git diff --quiet -- src && echo src-unchanged > $O.check || echo SRC-CHANGED > $O.check
npm run test:e2e > $O.verify 2>&1; echo "verify-exit $?" >> $O.check
echo "done $T $C $3 $(tr '\n' ' ' < $O.check)"
