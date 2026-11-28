# タイ語単語帳（thai-tango）

実用タイ語検定5〜3級の語彙を覚えるための単語帳PWAです。Androidのホーム画面に追加すると、アプリのように使えます。

## 主な機能（MVP）

- タイ文字のカードをタップすると、日本語の訳が表示される
- 発音ボタン（端末のタイ語音声で読み上げ）
- 声調付きの発音記号（最初は非表示で、「読み」ボタンで表示）
- 間隔反復：「覚えた／もう一度」で、次に出題する日を自動で決める（1→3→7→14→30日）
- 例文の自動生成（Gemini API。生成した例文は端末に保存）
- 単語一覧（検索、ステータスでの絞り込み）
- 学習記録の書き出しと読み込み

## スマホで使う

1. Android の Chrome で `https://<ユーザー名>.github.io/<リポジトリ名>/` を開く
2. メニューの「ホーム画面に追加」（または「アプリをインストール」）を選ぶ
3. 発音が鳴らない場合は、Androidの設定からタイ語の音声データをインストールする

例文を生成するには、[Google AI Studio](https://aistudio.google.com/) でAPIキーを発行して、アプリの設定画面に入力します。キーは端末の中にだけ保存されます。

## 開発

```bash
npm install
npm run dev      # 開発サーバー
npm test         # テスト
npm run build    # dist/ に出力
```

`main` ブランチに push すると、GitHub Actions がテストとビルドを行い、GitHub Pages に公開します（リポジトリの Settings → Pages → Source を「GitHub Actions」にしておく）。

## 単語データ

`src/data/words-g5.json` に収録しています。4級・3級は `words-g4.json` / `words-g3.json` として追加し、`src/lib/words.ts` で読み込みます。

```json
{ "id": "g5-001", "thai": "สวัสดี", "roman": "sà-wàt-dii", "ja": "こんにちは", "pos": "感動詞", "category": "あいさつ" }
```
