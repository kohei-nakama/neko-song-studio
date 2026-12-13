# 計測の設定と読み方

現状：GA4の測定ID `G-4KZ5WK8MEL` を設定済み。公開後の閲覧・操作が計測対象となる。管理画面での受信と拡張計測機能のオフ設定は別途確認する。設定前の利用者数・受注件数は不明であり、ゼロではない。過去の記録を後からGA4へ送信しない。

## 設定する場所

`assets/site-config.js` の `analytics.measurementId` が唯一の設定場所。空欄と `G-XXXXXXXXXX` のような仮IDではタグを読み込まず、通信もしない。`debug` は通常 `false`。

1. 正式なGA4ウェブストリームを用意し、サイトのアクセス解析に関する案内・必要な同意運用を確認する。
2. GA4管理画面のデータストリームで「拡張計測機能」をオフにする。特に自動フォーム計測・外部リンククリック・履歴変更のページビューは、このサイトの明示イベントと重複させない。
3. 測定IDを設定する。公開URLでタグが1つだけ読み込まれ、ページ読み込みごとの `page_view` が1件であることを確認する。
4. Tag Assistantを使うか、検証時のみ設定の `debug: true` を使う。GA4のDebugViewで開始・終了・再挑戦・リンク移動を1回ずつ操作して確認する。検証後は `debug: false` に戻す。
5. 氏名・メール・自由記述・写真URLを入力したテストで、イベントのパラメータにそれらが含まれないことを確認する。テストは架空の情報で行う。

本実装はイベント名とパラメータを許可リストで制限する。ページURLの自由なクエリとハッシュ、参照元のパス・クエリは送らない。フォーム値・受付番号は計測に含めない。受信側のアクセスログは別管理であり、この制限で受信サービスの保存内容まで制御するものではない。

参考：[Googleのイベントパラメータ設定](https://developers.google.com/analytics/devguides/collection/ga4/event-parameters)、[DebugView](https://support.google.com/analytics/answer/7201382)。カスタムパラメータを通常レポート・探索で使うには、対応するカスタム定義が必要。

## 日々見るもの

|段階|イベント／確認場所|意味|
|---|---|---|
|訪問|`page_view`、ページとスクリーン／集客|ゲームページを表示した利用者。開始とは別|
|開始|`cat_game_start`|プレイ開始。再挑戦でも1回増える|
|終了|`cat_game_end`|`result=time_up` または `game_over`。途中離脱は含まない|
|再挑戦|`cat_game_retry`|結果画面からの再挑戦。開始イベントも別途1回発生|
|共有への関心|`cat_game_share_click`|X投稿画面へ進むクリック。投稿完了数ではない|
|曲への関心|`cat_game_youtube_click`|`destination=video/channel`。再生完了数ではない|
|登録への関心|`cat_game_subscribe_click`|登録ページへのクリック。登録完了数ではない|
|商品への移動|`cat_game_product_click`|結果画面から制作例へ移動|
|商品・制作例・料金の閲覧|`original_song_view` / `original_song_examples_view` / `original_song_pricing_view`|各見出しが表示された時、ページあたり1回|
|作品を聴く|`original_song_example_click`|`song_id`で作品を区別|
|受付ページへの関心|`original_song_application_click`|受付ページへのクリック。申込成立ではない|
|受付状態|`original_song_form_view`|`status=preparing/ready/closed/unavailable`|
|申込開始|`original_song_form_start`|入力可能なフォームの最初のフォーカス|
|送信試行|`original_song_submit_attempt`|確認画面で送信した回数|
|送信結果|`original_song_submit_result`|`result=success` は受信側の保存成功応答を確認した場合だけ。受注・決済完了ではない|

`position` は `header / hero / game_card / product_intro / product_examples / pricing / game_result / content` など。必要なカスタムディメンションは `source_page, mode, result, position, destination, status, song_id, plan`。得点等を比較する場合は `score, play_seconds, fish_collected, max_combo` をカスタム指標に登録する。

ゲームの既存イベント（難易度・アイテム・目標・ミッション・猫解放・猫選択・HPへ戻る）も維持する。同じ操作をGTM等から再送信しない。

## ファネルの見方

GA4「探索」のファネルで、ゲーム訪問 → 開始 → 終了 → `cat_game_product_click` → 商品閲覧 → 受付ページ → 入力開始 → 送信成功を並べる。同一期間・同一利用者ベースで比較する。開始／終了の単純なイベント件数の比は、リトライや期間をまたぐプレイを含むため利用者の成約率とは呼ばない。

受付準備中は「入力開始」「送信成功」が発生しないのが正常。受注・入金・満足度は受付後の実記録で確認し、リンククリックで代用しない。広告ブロック、同意設定、端末変更による計測漏れがあるため、受信側の実受付件数も併記する。
