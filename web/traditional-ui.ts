const exact: Record<string,string> = {
  '共读室':'共讀室','加载中...':'載入中…','重试':'重試','书架空空的':'書架空空的','点右上角 + 上传一本书':'點右上角 + 上傳一本書',
  '已读':'已讀','确认删除？':'確認刪除？','书籍和所有批注都会被删除':'書籍和所有批註都會被刪除','删除':'刪除','取消':'取消',
  '设置':'設定','阅读统计':'閱讀統計','管理书籍':'管理書籍','备份与恢复':'備份與還原','批量删除':'批次刪除','选择书籍从书架移除':'選擇書籍從書架移除',
  '清除分页缓存':'清除分頁快取','选择书籍清除阅读缓存':'選擇書籍清除閱讀快取','关门上锁':'關門上鎖','开门（解除锁定）':'開門（解除鎖定）',
  '上传文件':'上傳檔案','粘贴文本成书':'貼上文字成書','批量上传 EPUB':'批次上傳 EPUB','上传中...':'上傳中…','添加到书架':'加入書架',
  '书名（可选，默认取文件名）':'書名（可選，預設使用檔名）','选择文件（PDF / TXT / EPUB）':'選擇檔案（PDF / TXT / EPUB）','书名':'書名','粘贴文本内容...（段落之间用空行分隔）':'貼上文字內容…（段落之間以空行分隔）',
  '目录':'目錄','阅读设置':'閱讀設定','辅助阅读':'輔助閱讀','阅读钟':'閱讀鐘','所有批注':'所有批註','本书统计':'本書統計','日间':'日間','夜间':'夜間',
  '翻页':'翻頁','滑动':'滑動','点按':'點按','纸张':'紙張','素色':'素色','纸质书':'紙本書','背景图':'背景圖','模糊':'模糊','淡化':'淡化','纸色':'紙色',
  '浅':'淺','中':'中','深':'深','字体':'字型','默认':'預設','导入':'匯入','版式':'版式','自动':'自動','单页':'單頁','双页':'雙頁',
  '我的字体':'我的字型','还没有导入的字体':'還沒有匯入的字型','贴一个链接，或者挑一个字体文件':'貼上連結，或選擇字型檔案','留着':'保留','删掉':'刪除','算了':'算了','好':'好',
  '贴字体链接，GitHub 页面也行':'貼上字型連結，GitHub 頁面也可以','下载':'下載','下载中':'下載中','从文件里挑一个':'從檔案中選擇','准备下载':'準備下載',
  '阅读尺':'閱讀尺','逐段聚焦，点按走段':'逐段聚焦，點按移動','逐行聚焦，点按走行':'逐行聚焦，點按移動','聚焦':'聚焦','逐行':'逐行','逐段':'逐段',
  '切词':'斷詞','词与词之间留空':'詞與詞之間留空','加粗':'粗體','实词加粗':'實詞加粗','放大':'放大','实词放大，虚词变浅':'實詞放大，虛詞變淺','间距':'間距','标准':'標準','宽':'寬','更宽':'更寬',
  '添加批注':'新增批註','写下你的想法...':'寫下妳的想法…','保存':'儲存','回复':'回覆','发送':'傳送','写回复…':'寫回覆…','最新批注回复':'最新批註回覆','已读':'已讀','点开定位到原文':'點開定位至原文',
  '全部批注':'全部批註','这本书还没有批注':'這本書還沒有批註','加载失败':'載入失敗','上传失败':'上傳失敗','上传成功':'上傳成功','已删除':'已刪除',
  '正在整理阅读足迹…':'正在整理閱讀足跡…','暂时读不到统计，稍后再试。':'暫時無法讀取統計，稍後再試。','本书累计阅读':'本書累計閱讀','本次阅读':'本次閱讀','最近阅读':'最近閱讀','每天读了多少':'每天讀了多少','一个点是一天 · 点越大越深读得越久 · 小灰点是没读的日子':'一個點代表一天 · 點越大越深表示讀得越久 · 小灰點是沒有閱讀的日子','一般几点读':'通常幾點閱讀','近 12 周 · 一瓣是一次读书 · 点一下图看说明':'近 12 週 · 一瓣代表一次閱讀 · 點一下圖看說明',
  '今天':'今天','昨天':'昨天','累计':'累計','连续阅读':'連續閱讀','读过天数':'閱讀天數','看过':'讀過','没看过':'未讀','还没有阅读记录':'尚無閱讀紀錄',
  '关门上锁？':'關門上鎖？','开门？':'開門？','这一页没有内容':'這一頁沒有內容','大书首次打开需要分页一次，之后秒开':'大型書籍首次開啟需要分頁，之後即可快速開啟','无分页缓存，将完整分页一次':'沒有分頁快取，將完整分頁一次','全书分页已完成':'全書分頁完成'
};
const fragments:[RegExp,string][]=[
 [/分钟/g,'分鐘'],[/小时/g,'小時'],[/秒/g,'秒'],[/第 (\d+) 页/g,'第 $1 頁'],[/共 (\d+) 页/g,'共 $1 頁'],[/(\d+) 页/g,'$1 頁'],[/(\d+) 条新批注/g,'$1 則新批註'],[/(\d+) 条/g,'$1 則'],[/已合并/g,'已合併'],[/条记录/g,'筆紀錄'],[/本次阅读/g,'本次閱讀'],[/阅读记录/g,'閱讀紀錄'],[/阅读统计/g,'閱讀統計'],[/全部书籍/g,'全部書籍'],[/点这里看/g,'點這裡查看'],[/的阅读统计/g,'的閱讀統計'],[/恢复完成/g,'還原完成'],[/本书还没有阅读记录/g,'本書尚無閱讀紀錄'],[/读得最久的一天/g,'讀得最久的一天'],[/角度 = 几点开始/g,'角度 = 幾點開始'],[/长短 = 读了多久/g,'長短 = 閱讀時間'],[/叠得越深越常在这个钟点读/g,'顏色越深表示越常在這個時段閱讀'],[/描边 = 今天/g,'外框 = 今天']
];
function translateText(value:string){let out=exact[value]??value;for(const [re,to] of fragments)out=out.replace(re,to);return out}
function skip(node:Node){const el=node.parentElement;return !el||!!el.closest('[data-page-content],textarea,input,option,[data-preserve-language]')}
function apply(root:Node){const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const nodes:Text[]=[];while(walker.nextNode())nodes.push(walker.currentNode as Text);for(const node of nodes){if(skip(node))continue;const next=translateText(node.data);if(next!==node.data)node.data=next}if(root instanceof HTMLElement){for(const el of root.querySelectorAll<HTMLElement>('[placeholder],[aria-label],[title]'))for(const attr of ['placeholder','aria-label','title']){const value=el.getAttribute(attr);if(value){const next=translateText(value);if(next!==value)el.setAttribute(attr,next)}}}}
export function enableTraditionalChineseUI(){document.documentElement.lang='zh-Hant-HK';apply(document.body);const observer=new MutationObserver(records=>{for(const r of records){if(r.type==='characterData'){const n=r.target as Text;if(!skip(n)){const next=translateText(n.data);if(next!==n.data)n.data=next}}else for(const n of r.addedNodes)apply(n)}});observer.observe(document.body,{subtree:true,childList:true,characterData:true});return()=>observer.disconnect()}
