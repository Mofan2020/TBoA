import webview
import subprocess
import random
import time
import os
import json
import sys
from datetime import datetime

# ========== 配置 ==========
APP_NAME = "TheBookOfAnswer"
HISTORY_DIR = os.path.expanduser("~/Library/Application Support/" + APP_NAME)
HISTORY_FILE = os.path.join(HISTORY_DIR, "history.json")

# ========== 工具函数 ==========
def resource_path(relative_path):
    """ 获取资源的绝对路径，适用于 PyInstaller 打包后的环境 """
    try:
        # PyInstaller 创建临时文件夹，_MEIPASS 指向该文件夹
        base_path = sys._MEIPASS
    except Exception:
        # 未打包时，使用当前脚本所在目录
        base_path = os.path.abspath(".")
    return os.path.join(base_path, relative_path)
def ensure_history_file():
    """确保历史记录目录和文件存在"""
    os.makedirs(HISTORY_DIR, exist_ok=True)
    if not os.path.exists(HISTORY_FILE):
        with open(HISTORY_FILE, 'w', encoding='utf-8') as f:
            json.dump([], f, ensure_ascii=False, indent=2)

def load_history():
    """加载历史记录"""
    try:
        with open(HISTORY_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception as e:
        print(f"[错误] 读取历史记录失败: {e}")
        return []

def save_history_entry(question, answer):
    """保存一条历史记录"""
    history = load_history()
    entry = {
        "timestamp": datetime.now().isoformat(),
        "question": question,
        "answer": answer
    }
    history.append(entry)
    # 保持最多 100 条（可选）
    if len(history) > 100:
        history = history[-100:]
    try:
        with open(HISTORY_FILE, 'w', encoding='utf-8') as f:
            json.dump(history, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f"[错误] 保存历史记录失败: {e}")

# ========== 配置文件加载 ==========
def load_config():
    """加载配置文件"""
    try:
        # 读取当前目录下的config.json文件
        with open(resource_path("config.json"), 'r', encoding='utf-8') as f:
            config = json.load(f)
        return config
    except FileNotFoundError:
        print("[错误] 找不到配置文件 'config.json'")
        return None
    except Exception as e:
        print(f"[错误] 读取配置文件失败: {e}")
        return None

# ========== Updater ==========
def run_updater():
    pass

# ========== API ==========
class Api:
    def __init__(self):
        self.config = load_config()
    
    def get_answer(self, question):
        if not question or not question.strip():
            return {"error": "请输入你的问题。"}
        
        # 检查配置是否加载成功
        if not self.config:
            return {"error": "配置文件加载失败。"}
        
        # 随机选择0-318之间的ID
        random_id = str(random.randint(0, self.config["MaxId"]))
        
        # 获取答案内容
        if random_id in self.config.get("Items", {}):
            answer_content = self.config["Items"][random_id]["content"]
            answer_text = f"关于 '{question}' 的答案是：{answer_content}"
        else:
            # 如果随机ID不存在，使用错误答案
            answer_text = "关于 '{question}' 的答案是：An error occurred when generating answers. Please try again."
        
        # 保存历史
        save_history_entry(question, answer_text)
        return {"answer": answer_text}

    def show_history(self):
        history = load_history()
        if not history:
            return {"message": "暂无历史记录。"}
        # 格式化为字符串（倒序：最新在前）
        lines = []
        for item in reversed(history[-20:]):  # 最多显示20条
            dt = datetime.fromisoformat(item["timestamp"])
            time_str = dt.strftime("%Y-%m-%d %H:%M")
            lines.append(f"[{time_str}]\n问：{item['question']}\n答：{item['answer']}\n")
        return {"history_text": "\n" + "\n".join(lines)}

    def show_info(self):
        """显示关于信息"""
        if not self.config:
            return {"info": "配置文件加载失败。"}
        
        about_text = self.config.get("About", "暂无信息。")
        return {"info": about_text}

# ========== 启动 ==========
if __name__ == '__main__':
    ensure_history_file()
    run_updater()
    api = Api()
    webview.create_window(
        "The Book of Answer",
        "frontend/index.html",
        js_api=api,
        width=500,
        height=700,
        resizable=False
    )
    webview.start(debug=False)



