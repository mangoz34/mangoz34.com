# 推し活實作交接已移至開發分支

請先閱讀 **[最新完整交接文件](https://github.com/mangoz34/mangoz34.com/blob/plan/personal-site-next/docs/oshikatsu-implementation-plan.md)**。這個舊分支只保留交接入口，請勿從這裡開工。

1. 在 mangoz34.com 的 Git 根目錄讀取 AGENTS.md，確認工作樹與遠端，執行 `git fetch origin`。
2. 按新版文件第 2 節，從 `origin/plan/personal-site-next` 最新提交開 `feat/oshikatsu-live-archive`。若與 Jerry 共用目錄，請使用獨立 worktree。
3. 沿用 About 已有的 LiveArchive、shows.ts 和 Instagram 入口，完成第 1 至 9 節。未經確認的場次僅可用於測試。
