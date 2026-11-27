# Apps

Deployable user-facing applications. Backend services do not belong here.

See the root `README.md` and `governance/repository-structure.json` for repository rules.


npm run build
npm run preview

CD K:\Pan Solutions\HRUC\Code\HRUC Automation\apps\portal-ui\dist

Remove-Item "..\portal-ui-dist.zip" -Force -ErrorAction SilentlyContinue

python -c "import zipfile,pathlib; root=pathlib.Path('.'); z=zipfile.ZipFile('../portal-ui-dist.zip','w',zipfile.ZIP_DEFLATED); [(z.write(p,p.relative_to(root).as_posix())) for p in root.rglob('*') if p.is_file()]; z.close()"

tar -tf ..\portal-ui-dist.zip

az webapp deploy `
  --resource-group HRUC-Automation-RG `
  --name app-dashboard-dev-uks-001 `
  --src-path "..\portal-ui-dist.zip" `
  --type zip

pm2 serve /home/site/wwwroot --no-daemon --spa

npm.cmd run build -- --mode uat
npm.cmd run build -- --mode production
npm.cmd run build -- --mode development
npm.cmd run build -- --mode developmentcicd