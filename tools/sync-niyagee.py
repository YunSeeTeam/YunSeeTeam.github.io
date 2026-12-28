"""从发布后台同步 NiyaGee 的最新版本，写入 assets/niyagee/release.js。

为什么不让网页直接请求发布接口：
  接口不接受来自其他网站的浏览器请求（返回 403），所以由脚本取数据，网页只读取生成的文件。

下载链接为什么能一直有效：
  release.js 里保存的是发布后台的固定链接。每次点击，后台都会换成一条新的中国移动云盘直链，
  直链本身 15 分钟就失效，因此不能写进网页。每个版本的固定链接不同，发布新版后需要重新同步。

用法（在仓库根目录）：
  python tools/sync-niyagee.py

.github/workflows/sync-niyagee.yml 会定时运行它，内容有变化才提交。只用标准库，无需安装任何依赖。
数据缺失或格式不对时直接报错退出，不会改动现有文件。
"""
import json
import pathlib
import re
import sys
import time
import urllib.parse
import urllib.request

API = 'https://console.karpov.cn/api/v1/apps/9f26d18e-b2cf-4d86-a3b9-21cc50844d06'
HOST = 'console.karpov.cn'
OUT = pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'niyagee' / 'release.js'
HISTORY = 12  # 网页上最多展示的版本数


def fetch(path):
    request = urllib.request.Request(API + path, headers={'Accept': 'application/json', 'User-Agent': 'yunsee-site-sync'})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                body = json.load(response)
            break
        except (OSError, ValueError) as error:
            if attempt == 2:
                raise SystemExit(f'取不到发布数据：{error}')
            time.sleep(4 * (attempt + 1))
    if body.get('code') != 200 or not body.get('data'):
        raise SystemExit(f'发布接口返回异常：{body.get("code")} {body.get("message")}')
    return body['data']


def need(ok, what):
    if not ok:
        raise SystemExit(f'发布数据不对：{what}')


def notes(markdown):
    """逐条返回更新说明的纯文本。有列表时只取列表项，「可直接覆盖升级」这类附加说明不上网页。"""
    items, others = [], []
    for line in (markdown or '').splitlines():
        text = re.sub(r'\*\*|__|`', '', line).strip()
        text = re.sub(r'\[([^\]]+)\]\([^)]*\)', r'\1', text)
        item = re.match(r'(?:[-*+•]|\d+[.)])\s+(.+)', text)
        if item:
            items.append(item.group(1))
        elif text:
            others.append(text)
    return items or others


def entry(release):
    version = release.get('version', '')
    need(re.fullmatch(r'\d+(?:\.\d+){1,3}', version), f'版本号 {version!r}')
    date = str(release.get('publishedAt', ''))[:10]
    need(re.fullmatch(r'\d{4}-\d{2}-\d{2}', date), f'{version} 的发布日期')
    return {'version': version, 'date': date, 'title': (release.get('title') or '').strip(),
            'notes': notes(release.get('notesMarkdown'))}


def main():
    latest = fetch('/releases/latest?platform=android')
    history = fetch('/releases?platform=android')
    if isinstance(history, dict):
        history = next((value for value in history.values() if isinstance(value, list)), [])

    need(latest.get('assets'), '最新版本没有安装包')
    asset = next((a for a in latest['assets'] if a.get('abi') == 'universal'), latest['assets'][0])
    url = urllib.parse.urlsplit(asset.get('downloadUrl') or '')
    need(url.scheme == 'https' and url.hostname == HOST, '下载链接不是发布后台的 https 地址')
    need(isinstance(asset.get('fileSize'), int) and asset['fileSize'] > 1_000_000, '安装包大小')
    need(re.fullmatch(r'[0-9a-f]{64}', asset.get('sha256') or ''), '安装包 SHA-256')

    head = entry(latest)
    rows = [entry(release) for release in history]
    if all(row['version'] != head['version'] for row in rows):
        rows.insert(0, head)
    rows.sort(key=lambda row: [int(part) for part in row['version'].split('.')], reverse=True)

    data = {
        'version': head['version'],
        'versionCode': latest.get('versionCode'),
        'date': head['date'],
        'title': head['title'],
        'size': asset['fileSize'],
        'sha256': asset['sha256'],
        'minOs': (latest.get('minOsVersion') or '').strip(),
        'download': asset['downloadUrl'],
        'history': rows[:HISTORY],
    }
    text = ('/* 由 tools/sync-niyagee.py 生成，不要手动修改。 */\nwindow.NIYAGEE_RELEASE = '
            + json.dumps(data, ensure_ascii=False, indent=2).replace('</', '<\\/') + ';\n')
    if OUT.exists() and OUT.read_text(encoding='utf-8') == text:
        print(f'没有变化，当前是 {data["version"]}')
        return
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(text, encoding='utf-8', newline='\n')
    print(f'已更新到 {data["version"]}（{data["date"]}）')


if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    main()
