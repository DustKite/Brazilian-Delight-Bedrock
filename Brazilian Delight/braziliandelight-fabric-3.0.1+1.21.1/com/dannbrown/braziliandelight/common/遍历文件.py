import os
import sys
import subprocess

def is_binary(file_path):
    """简单判断文件是否为二进制格式"""
    try:
        with open(file_path, 'rb') as f:
            chunk = f.read(8192)
            if b'\0' in chunk:  # 包含空字节通常是二进制
                return True
            return False
    except:
        return True

def read_java_and_class_files(max_depth=None, output_file="java_class_content.txt"):
    script_path = os.path.abspath(sys.argv[0])
    script_dir = os.path.dirname(script_path)
    output_full_path = os.path.abspath(os.path.join(script_dir, output_file))
    
    # 检查javap是否可用
    javap_available = True
    try:
        subprocess.run(["javap", "-version"], capture_output=True, check=True)
    except (subprocess.CalledProcessError, FileNotFoundError):
        javap_available = False
        print("⚠️ 提示：未找到javap命令，.class文件将无法解析")
    
    print(f"\n🔍 脚本所在目录：{script_dir}")
    print(f"🚀 开始全量处理文件...")

    all_content = []
    root_depth = script_dir.count(os.sep)
    
    # 定义已知后缀
    TEXT_EXTS = (".java", ".json", ".mcmeta", ".lang")
    ASSET_EXTS = (".png", ".ogg")
    
    stats = {"text_files": 0, "class_files": 0, "asset_files": 0, "other_text": 0, "other_binary": 0}
    
    for dirpath, dirnames, filenames in os.walk(script_dir):
        current_depth = dirpath.count(os.sep) - root_depth
        if max_depth is not None and current_depth > max_depth:
            del dirnames[:]
            continue
        
        for filename in filenames:
            file_full_path = os.path.abspath(os.path.join(dirpath, filename))
            
            # 排除脚本自身和输出文件
            if file_full_path == script_path or file_full_path == output_full_path:
                continue

            ext = filename.lower()
            
            # --- 1. 处理已知源码/配置类文本 ---
            if ext.endswith(TEXT_EXTS):
                file_type = ext.split('.')[-1].upper()
                try:
                    with open(file_full_path, "r", encoding="utf-8", errors="ignore") as f:
                        source = f.read()
                    all_content.append(f"=============================================\n📄 [{file_type}源码] {file_full_path}\n=============================================\n{source}\n\n")
                    stats["text_files"] += 1
                except Exception as e:
                    all_content.append(f"❌ [{file_type}] 读取失败: {file_full_path} ({str(e)})\n\n")

            # --- 2. 处理 .class 字节码 ---
            elif ext.endswith(".class"):
                if javap_available:
                    try:
                        result = subprocess.run(["javap", "-c", file_full_path], capture_output=True, encoding="utf-8", errors="ignore", check=True)
                        all_content.append(f"=============================================\n⚙️ [CLASS解析] {file_full_path}\n=============================================\n{result.stdout}\n\n")
                        stats["class_files"] += 1
                    except:
                        all_content.append(f"❌ [CLASS] 解析失败: {file_full_path}\n\n")
                else:
                    all_content.append(f"❓ [CLASS] 未解析(无javap): {file_full_path}\n\n")

            # --- 3. 处理已知资源文件（仅记录路径） ---
            elif ext.endswith(ASSET_EXTS):
                file_type = ext.split('.')[-1].upper()
                all_content.append(f"=============================================\n🖼️ [{file_type}资源] {file_full_path}\n=============================================\n(仅记录路径)\n\n")
                stats["asset_files"] += 1

            # --- 4. 统一识别：处理其他所有格式 ---
            else:
                if is_binary(file_full_path):
                    # 如果识别为二进制文件（如 .jar, .exe, .zip）
                    all_content.append(f"=============================================\n📦 [其他二进制] {file_full_path}\n=============================================\n(二进制文件，仅记录路径)\n\n")
                    stats["other_binary"] += 1
                else:
                    # 如果识别为未知后缀的文本文件（如 .txt, .md, .properties, .py, .yml 等）
                    try:
                        with open(file_full_path, "r", encoding="utf-8", errors="ignore") as f:
                            source = f.read()
                        all_content.append(f"=============================================\n📝 [其他文本] {file_full_path}\n=============================================\n{source}\n\n")
                        stats["other_text"] += 1
                    except:
                        all_content.append(f"=============================================\n❓ [未知格式] {file_full_path}\n=============================================\n(无法读取内容)\n\n")

    # 写入结果
    if all_content:
        try:
            with open(output_full_path, "w", encoding="utf-8") as f:
                f.write("".join(all_content))
            print(f"\n🎉 处理完成！结果已写入：{output_full_path}")
            print(f"📊 统计报告：")
            print(f"   - 核心源码 ({'/'.join(TEXT_EXTS)}): {stats['text_files']}")
            print(f"   - 字节码 (CLASS): {stats['class_files']}")
            print(f"   - 多媒体资源 ({'/'.join(ASSET_EXTS)}): {stats['asset_files']}")
            print(f"   - 未知后缀文本: {stats['other_text']}")
            print(f"   - 其他二进制文件: {stats['other_binary']}")
        except Exception as e:
            print(f"\n❌ 写入失败：{str(e)}")
    else:
        print("\nℹ️ 未发现任何文件")

if __name__ == "__main__":
    # 可以通过 max_depth 限制深度，None 为递归所有子目录
    read_java_and_class_files(max_depth=None)