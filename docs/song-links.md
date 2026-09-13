# 曲と制作例の対応

2026-09-13にYouTube公式oEmbedで曲名と公開者 `猫ソングスタジオ_Kouhei Nakama`（`@nekosong_kouhei`）を確認。

|設定ID|曲名|公開URL|
|---|---|---|
|catKnows|猫は知っている|https://www.youtube.com/watch?v=XkligCLwXvM|
|youCan|君はできる、必ずできる|https://www.youtube.com/watch?v=t1rMK4Rj--0|

制作例は自主制作作品であり、有料顧客の事例ではない。動画の再生はYouTube側で行う。動画の存在と公開者は確認済みだが、全編の品質評価・納品実績の検証を意味しない。

ゲームは0〜49点で `catKnows`、150点以上で `youCan` を案内する。50〜99点と100〜149点は対応動画を確認できていないため、曲名を断定せず「チャンネルで猫ソングを探す」と表示する。

従来の希望曲名（猫スヤスヤ／猫スナックRUN／てくてく猫／猫魔神）は `assets/site-config.js` の `requestedTitle` に残している。確認できた作品を `songs` に追加し、該当する `gameRecommendations.songId` を設定する。実在未確認の動画IDを作らない。

曲URLにはYouTubeへ移るときだけUTMを付ける。サイト内の商品・受付リンクにはUTMを付けず、`position`と移動イベントで区別する。
