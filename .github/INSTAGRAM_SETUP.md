# Instagram 投稿の自動更新

HPの投稿欄は `instagram-posts.json` を読み込みます。GitHub Pages のデプロイ時に、GitHub Actions が `@hashidalab5101` の新しい投稿を最大2件取得し、画像と一覧データをサイトの成果物へ加えます。毎日12:17（日本時間）に更新を試みます。Instagramの投稿直後に即時反映される仕組みではありません。

## 有効化

1. `@hashidalab5101` がビジネスまたはクリエイターのプロアカウントであることを確認する。
2. Meta for Developers で Instagram API with Instagram Login を設定し、同アカウントを接続する。必要な権限は `instagram_business_basic`。
3. 同アカウント用の長期アクセストークンを生成する。トークンをリポジトリのファイルや公開ページへ書かない。
4. GitHub リポジトリの **Settings → Secrets and variables → Actions → New repository secret** で、名前を `INSTAGRAM_ACCESS_TOKEN` として登録する。
5. **Actions → Deploy static site to GitHub Pages → Run workflow** を一度実行し、投稿欄が更新されるか確認する。

Secret が未設定の間は、指定された2件の投稿プレビューを表示します。定期実行時はデプロイを行いません。トークンが失効した場合は、新しいトークンを同じ Secret に登録し直してください（Meta の長期トークンは通常60日間）。

取得スクリプトは `scripts/update-instagram.mjs` です。取得先が別アカウントだった場合は公開内容を更新せずエラーにします。
