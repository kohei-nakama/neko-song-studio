# 猫ソングスタジオ 今日の1曲ネコ占い

## ゲームから制作例・受付への導線

ゲームと既存の商品紹介を保持し、日替わりミッション・猫コレクションの結果から制作例と料金へ進める構成を追加しています。受付は現在未設定です。GA4にはサイト用の測定IDを設定済みで、ページ閲覧とゲーム操作などのアクセス解析を行います。フォームの氏名・メール・自由記述は明示的な計測イベントに含めません。GA4側の拡張計測機能はオフにし、受信は管理画面で確認してください。

- 設定は `assets/site-config.js` に集約。
- [計測の設定・指標](docs/measurement.md)
- [受付の接続契約・公開先の判断](docs/reception-setup.md)
- [曲リンクの検証と差し替え](docs/song-links.md)
- [2週間の運用と投稿下書き](docs/operations-2weeks.md)
- [検証結果と未接続の項目](docs/verification.md)

### 開発用の確認

`node tests/analytics.test.mjs` でタグの未設定・二重ロード・個人情報フィルタと構文を検証できます。

`node tests/preview.mjs 8805` でローカル確認。`http://127.0.0.1:8805/_qa/game` はゲーム回帰テスト、`/_qa/form?scenario=success` は受信を模したフォーム検証です。フォームのシナリオは `preparing`, `success`, `error`, `invalid`, `html`, `timeout`, `full`, `closed`, `status-error`, `unverified`。結果は各ページの `qa-report` に表示されます。受信先への通信は模擬応答で置き換え、実送信しません。QAルートはローカルサーバー専用で本番サイトには存在しません。

猫ソングスタジオの参加型コンテンツとして、スマホで遊べる静的Webアプリ「今日の1曲ネコ占い」を追加・改善しています。

## 追加機能

- トップページの目立つ位置に「今日の1曲ネコ占い」導線を追加
- NEWS欄にネコ占い改善のお知らせを追加
- 作品一覧に「癒し」「元気」「かわいい」「学び」「季節」「かっこいい」などの気分タグを追加
- `neko-uranai.html` で、今日のネコタイプ・運勢・ラッキー要素・おすすめ猫ソングを表示
- 猫タイプごとにYouTube曲またはYouTube検索/チャンネルへ誘導
- 対応曲がない猫タイプでは、新曲リクエスト導線を表示
- Xでリクエスト文を投稿するボタンと、リクエスト文をコピーするボタンを追加
- 今日の日付と入力内容を使ったseed方式で、同じ日は同じ結果を表示
- 入力内容は外部送信せず、この端末の `localStorage` にのみ保存。保存できない環境でも占いは動作

## 曲データの場所

猫タイプと曲の紐づけは `assets/neko-uranai.js` の `songCatalogByCatType` にまとめています。

曲を追加する場合は、対象の猫タイプに次の形式でデータを追加・変更してください。

```js
王様猫: {
  title: "王様猫のごきげん行進曲",
  theme: "堂々としたマイペース",
  description: "おすすめ理由をここに書きます。",
  youtubeUrl: "https://www.youtube.com/@nekosong_kouhei",
  streamingUrl: "",
  streamingLinks: [],
  status: "missing",
  requestMessage: "王様猫をテーマにした猫ソングを聴いてみたいです！",
}
```

公開済みの曲は `status: "available"`、未制作テーマは `status: "missing"` にしてください。

## ローカル確認

ブラウザで `neko-uranai.html` を直接開くと動作確認できます。サーバー、ログイン、DBは不要です。

任意の静的サーバーで確認する場合は、このディレクトリを公開ルートにして次のURLを開いてください。

```text
http://localhost:8000/
http://localhost:8000/neko-uranai.html
```

## GitHub Pagesでの公開

GitHub Pagesの公開元をリポジトリルートに設定してください。

公開URL:

```text
https://kohei-nakama.github.io/neko-song-studio/
https://kohei-nakama.github.io/neko-song-studio/neko-uranai.html
```

## 今後の改善案

- YouTubeの曲URLが増えたら、猫タイプごとの直接リンクを増やす
- 結果カードを画像として保存できる機能を追加する
- 季節イベントや記念日に合わせて猫タイプ、ラッキー要素、曲の候補を増やす
- 気分タグで作品を絞り込める簡易フィルターを追加する


## ぴたボイス（音あて・音程ゲーム）

トップの「音あそび」からサイト内のゲーム本体へ移動します。ログインは不要です。

- `pitavoice/ear.html` は全10問の1人用音あて。7音／12音と音域を選択でき、採点後に正解音を聴き直せます。
- `pitavoice/index.html` は6,000のお題を音程に合わせて読むゲーム。2〜12人のランキング・勝ち抜けと個人練習に対応します。文章の正誤は判定しません。
- 音声は端末内だけで処理し、録音・送信しません。声のゲームはユーザーが許可したときだけマイクを取得します。
- ぴたボイス用の履歴と対戦は同じ端末のブラウザに保存します。以前のChatGPT Site版とは保存先が異なり、自動移行はありません。
- 共有サイトへの影響を避けるため、本版ではService Workerを登録しません。マニフェストのスコープはゲームのディレクトリだけです。
- `node --test tests/pitavoice/*.test.mjs` で採点・対戦・音あてのロジックを確認できます。
