import os
import shutil
import sys
import io
from pathlib import Path

# 修复Windows控制台编码问题
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

def get_user_input(prompt: str, allow_esc: bool = True, allow_empty: bool = False) -> str | None:
    """极简版输入函数：支持纯英文/中文，ESC取消，回车确认"""
    try:
        import msvcrt
        while msvcrt.kbhit(): msvcrt.getwch()
        
        print(prompt, end="", flush=True)
        input_chars =[]
        
        while True:
            char = msvcrt.getwch()
            
            if char == '\x1b':  
                if allow_esc:
                    print("\n⏹️  已取消当前操作")
                    return None
                continue
            
            elif char in['\r', '\n']:  
                print()
                if not input_chars:
                    if allow_empty: return ""
                    else:
                        print("❌ 输入不能为空，请重新输入：", end="", flush=True)
                        continue
                return ''.join(input_chars).strip()
            
            elif char == '\x08':  
                if input_chars:
                    input_chars.pop()
                    sys.stdout.write('\b \b')
                    sys.stdout.flush()
                continue
            
            if char.isprintable():  
                input_chars.append(char)
                sys.stdout.write(char)
                sys.stdout.flush()
                
    except ImportError:
        while True:
            user_input = input(prompt).strip()
            if user_input.lower() in['esc', 'escape']:
                print("⏹️  已取消当前操作")
                return None
            if not user_input and not allow_empty:
                print("❌ 输入不能为空，请重新输入！")
                continue
            return user_input

def get_script_dir() -> Path:
    return Path(sys.argv[0]).resolve().parent

def search_files_with_logic(parsed_groups: list[dict], root_dir: Path, file_exts: list[str]) -> list[Path]:
    """支持 AND(&)、OR(|)、NOT(!) 混合逻辑的超级搜索器，支持多种后缀"""
    
    # 提取所有要扫描的词
    all_kws = set()
    for grp in parsed_groups:
        all_kws.update(grp['pos'])
        all_kws.update(grp['neg'])

    # 构建友好的提示信息
    display_parts = []
    for grp in parsed_groups:
        parts = []
        for p in grp['pos']: parts.append(f"包含'{p}'")
        for n in grp['neg']: parts.append(f"无'{n}'")
        grp_str = " 且 ".join(parts)
        if len(parts) > 1: display_parts.append(f"({grp_str})")
        else: display_parts.append(grp_str)
    kw_display = " 或 ".join(display_parts)
    ext_display = "/".join(file_exts)
    
    print(f"\n🔍 正在搜索目录 '{root_dir.name}' 下满足规则 [{kw_display}] 的 {ext_display} 文件...")
    
    matched_files =[]
    
    for file_path in root_dir.rglob("*"):
        # 判断文件后缀是否在我们允许的列表里
        if file_path.is_file() and file_path.suffix.lower() in file_exts:
            try:
                matched_words = set()
                with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                    for line in f:
                        for kw in all_kws:
                            if kw not in matched_words and kw in line:
                                matched_words.add(kw)
                        
                        # 1. 【提前成功】检测
                        early_match = False
                        for grp in parsed_groups:
                            if not grp['neg'] and grp['pos'].issubset(matched_words):
                                early_match = True
                                break
                        if early_match:
                            break
                            
                        # 2. 【提前出局】检测
                        all_dead = True
                        for grp in parsed_groups:
                            is_grp_dead = any(n in matched_words for n in grp['neg'])
                            if not is_grp_dead:
                                all_dead = False
                                break
                        if all_dead:
                            break
                            
                # 最终结算这个文件是否满足任一规则组
                file_matched = False
                for grp in parsed_groups:
                    if grp['pos'].issubset(matched_words) and not any(n in matched_words for n in grp['neg']):
                        file_matched = True
                        break
                        
                if file_matched:
                    matched_files.append(file_path)
                    print(f"✅ 完美匹配：{file_path.name}")
                    
            except Exception:
                pass
                
    return matched_files

def replace_text_in_files(file_list: list[Path], replacements: dict):
    print(f"\n🔄 开始执行批量替换...")
    success_count = 0
    for file_path in file_list:
        try:
            content = file_path.read_text(encoding='utf-8', errors='ignore')
            original_content = content
            for old_text, new_text in replacements.items():
                content = content.replace(old_text, new_text)
            if content != original_content:
                file_path.write_text(content, encoding='utf-8')
                success_count += 1
        except Exception as e:
            print(f"❌ 替换失败 {file_path.name}：{e}")
    print(f"✨ 替换完成！成功修改了 {success_count} 个文件里面的内容。\n" + "-"*40)

def move_files_to_folder(file_list: list[Path], target_folder: Path):
    target_path = target_folder.resolve()
    target_path.mkdir(parents=True, exist_ok=True)
    success_count = 0
    print(f"\n📤 开始移动文件到：{target_path}")
    for file_path in file_list:
        try:
            dest_path = target_path / file_path.name
            counter = 1
            while dest_path.exists():
                dest_path = target_path / f"{file_path.stem}_{counter}{file_path.suffix}"
                counter += 1
            shutil.move(str(file_path), str(dest_path))
            success_count += 1
        except Exception as e:
            print(f"❌ 移动失败 {file_path.name}：{e}")
    print(f"🎉 成功移动 {success_count} 个文件！\n" + "-"*40 + "\n")

def select_nested_folder(base_dir: Path) -> Path | None:
    current_dir = base_dir.resolve()
    while True:
        subfolders =[f for f in current_dir.iterdir() if f.is_dir()]
        print(f"\n📌 当前位置：{current_dir}")
        print(f"1. 确认移动到这里  2. 进入子文件夹  3. 新建文件夹  4. 返回上级  5. 取消")
        
        choice = get_user_input("请选择 (1-5)：", allow_esc=True, allow_empty=False)
        if choice in[None, '5']: return None
        if choice == '1': return current_dir
        elif choice == '2' and subfolders:
            for idx, folder in enumerate(subfolders, 1): print(f"   {idx}. {folder.name}")
            folder_idx = get_user_input(f"选择序号(1-{len(subfolders)})：", allow_esc=True)
            if folder_idx and folder_idx.isdigit() and 1 <= int(folder_idx) <= len(subfolders):
                current_dir = subfolders[int(folder_idx)-1]
        elif choice == '3':
            new_name = get_user_input("输入新文件夹名称：", allow_esc=True)
            if new_name:
                current_dir = current_dir / new_name
                current_dir.mkdir(exist_ok=True)
        elif choice == '4':
            current_dir = current_dir.parent

def main():
    script_dir = get_script_dir()
    print("======= 极速文件搜刮与替换工具 (终极大师版) =======")
    
    try:
        while True:
            print("\n💡 搜索逻辑大师绝招：")
            print("   👉 [且]：用 & 隔开。如 A & B (必须同时有)")
            print("   👉 [或]：用 | 隔开。如 A | B (有A或有B都行)")
            print("   👉 [无]：用 ! 或 ！ 或 - 开头。如 A & ！B (有A且绝对不能有B)")
            print("   ✨ 组合：钻石剑 & ！附魔 | 铁剑 & -耐久")
            
            keyword_input = get_user_input(
                "\n请输入【搜索规则】(直接按ESC退出)：\n>", 
                allow_esc=True, allow_empty=False
            )
            if keyword_input is None or keyword_input.lower() == 'quit':
                break
                
            # --- 核心：解析逻辑规则 (完美兼容中英文符号) ---
            parsed_groups =[]
            for or_part in keyword_input.split('|'):
                and_group =[k.strip() for k in or_part.split('&') if k.strip()]
                if not and_group: continue
                
                pos_set = set()
                neg_set = set()
                for kw in and_group:
                    # 只要开头是 中/英感叹号 或 中/英减号，统统判定为“排除词”
                    if kw.startswith(('!', '！', '-', '－')):
                        actual = kw[1:].strip()  # 截取符号后面的真正词汇
                        if actual: neg_set.add(actual)
                    else:
                        pos_set.add(kw)
                
                if pos_set or neg_set:
                    parsed_groups.append({'pos': pos_set, 'neg': neg_set})
                    
            if not parsed_groups:
                print("⚠️ 规则解析为空，请重新输入。")
                continue
            # ----------------------------------------------------
            
            root_input = get_user_input(f"请输入搜索目录 (回车默认当前脚本所在目录)：", allow_esc=True, allow_empty=True)
            if root_input is None: continue
            root_dir = Path(root_input) if root_input else script_dir
            
            # ----------------- 🌟新增：文件后缀选择🌟 -----------------
            ext_prompt = (
                "\n📄 请选择或输入要搜索的【文件后缀】：\n"
                "   1. json      2. js        3. lang\n"
                "   4. json+js   5. json+lang 6. js+lang\n"
                "   7. json+js+lang (三者混合)\n"
                "   (你也可以直接手打，例如 txt 或 txt+xml，用+号连接即可。直接回车默认搜 json)\n> "
            )
            ext_input = get_user_input(ext_prompt, allow_esc=True, allow_empty=True)
            if ext_input is None: continue
            
            file_exts = []
            if ext_input == "": file_exts = [".json"]
            elif ext_input == "1": file_exts = [".json"]
            elif ext_input == "2": file_exts = [".js"]
            elif ext_input == "3": file_exts = [".lang"]
            elif ext_input == "4": file_exts = [".json", ".js"]
            elif ext_input == "5": file_exts = [".json", ".lang"]
            elif ext_input == "6": file_exts = [".js", ".lang"]
            elif ext_input == "7": file_exts = [".json", ".js", ".lang"]
            else:
                # 自由解析输入的后缀，例如输入 "txt+json"
                for e in ext_input.split('+'):
                    e = e.strip().lower()
                    if e:
                        # 确保带着小数点
                        file_exts.append(e if e.startswith('.') else f".{e}")
                # 防止手抖只输入加号等情况
                if not file_exts:
                    file_exts = [".json"]
            # --------------------------------------------------------
            
            # 搜索结果
            matched_files = search_files_with_logic(parsed_groups, root_dir, file_exts)
            if not matched_files:
                print(f"ℹ️ 未找到任何匹配的内容，请重试。\n" + "-"*40 + "\n")
                continue
                
            base_dir = matched_files[0].parent
            
            # 替换环节
            print(f"\n📝 一共抓到了 {len(matched_files)} 个完美匹配的文件。")
            do_replace = get_user_input("是否要在这批文件里面进行【内容替换】？(输入 y 开始，直接回车跳过)：", allow_esc=True, allow_empty=True)
            
            if do_replace and do_replace.lower() in['y', 'yes']:
                replacements = {}
                print("\n--- 🔧 设置替换规则 (直接回车结束添加) ---")
                while True:
                    old_text = get_user_input("\n▶ 要替换掉的【旧词】(回车结束)：", allow_esc=True, allow_empty=True)
                    if not old_text: break
                    new_text = get_user_input(f"▶ 把 '{old_text}' 替换成【新词】：", allow_esc=True, allow_empty=True)
                    if new_text is None: continue
                    replacements[old_text] = new_text
                    print(f"✔️ 规则：[{old_text}] ➡️ [{new_text}]")
                if replacements: replace_text_in_files(matched_files, replacements)
            
            # 移动环节
            print(f"\n📌 基准目录：{base_dir}")
            target_input = get_user_input(
                f"📁 移动到【文件夹名称/绝对路径】(自动创建)\n"
                f"   (回车进多级菜单，按 ESC 原地不动)：", 
                allow_esc=True, allow_empty=True
            )
            
            if target_input is None:
                print("已跳过移动，保留在原处。\n" + "-"*40 + "\n")
                continue
            if target_input == "":
                target_folder = select_nested_folder(base_dir)
                if not target_folder: continue
            else:
                target_path = Path(target_input)
                target_folder = target_path if target_path.is_absolute() else base_dir / target_input
            
            move_files_to_folder(matched_files, target_folder)
                
    except KeyboardInterrupt:
        print("\n\n⚠️ 强制中断退出。")
    print("👋 程序已退出")

if __name__ == "__main__":
    main()