// 调用 Python 函数的通用方法
function callPython(funcName, ...args) {
    return new Promise((resolve, reject) => {
        if (window.pywebview) {
            pywebview.api[funcName](...args).then(resolve).catch(reject);
        } else {
            reject(new Error('PyWebView not loaded'));
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    const historyBtn = document.getElementById('historyBtn');
    const startBtn = document.getElementById('startBtn');
    const questionInput = document.getElementById('questionInput');
    const infoBtn = document.getElementById('infoBtn');
    const imagePlaceholder = document.querySelector('.image-placeholder');
    const modal = document.getElementById('historyModal');
    const closeModal = document.querySelector('.close');
    const historyContent = document.getElementById('historyContent');

    // 添加悬停效果
    imagePlaceholder.addEventListener('mouseenter', () => {
        imagePlaceholder.style.transform = 'scale(1.05)';
    });

    imagePlaceholder.addEventListener('mouseleave', () => {
        imagePlaceholder.style.transform = 'scale(1)';
    });

    // 打开历史记录弹窗
    historyBtn.addEventListener('click', async () => {
        try {
            const res = await callPython('show_history');
            if (res.message) {
                // 如果没有历史记录，显示提示信息
                historyContent.innerHTML = `<div class="history-item"><p>${res.message}</p></div>`;
                modal.style.display = 'block';
            } else if (res.history_text) {
                // 解析历史记录文本并格式化显示
                const historyItems = parseHistoryText(res.history_text);
                displayHistoryItems(historyItems);
                modal.style.display = 'block';
            }
        } catch (err) {
            console.error(err);
            historyContent.innerHTML = '<div class="history-item"><p>加载历史记录失败</p></div>';
            modal.style.display = 'block';
        }
    });

    // 关闭弹窗
    closeModal.addEventListener('click', () => {
        modal.style.display = 'none';
    });

    // 点击弹窗外部关闭
    window.addEventListener('click', (event) => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });

    infoBtn.addEventListener('click', async () => {
        try {
            const res = await callPython('show_info');
            if (res.info) {
                alert(res.info);
            }
        } catch (err) {
            console.error(err);
            alert('加载信息失败');
        }
    });

    startBtn.addEventListener('click', async () => {
        const question = questionInput.value.trim();
        if (!question) {
            // 添加震动效果提醒用户输入问题
            questionInput.style.animation = 'shake 0.5s';
            setTimeout(() => {
                questionInput.style.animation = '';
            }, 500);
            alert('请输入你的问题。');
            return;
        }

        startBtn.disabled = true;
        startBtn.textContent = '测定中...';
        
        // 添加加载动画效果
        imagePlaceholder.classList.add('loading');

        try {
            const res = await callPython('get_answer', question);
            if (res.error) {
                alert(res.error);
            } else {
                // 显示答案时添加效果
                imagePlaceholder.classList.remove('loading');
                imagePlaceholder.classList.add('answer-reveal');
                setTimeout(() => {
                    imagePlaceholder.classList.remove('answer-reveal');
                }, 1000);
                
                alert(res.answer);
            }
        } catch (err) {
            console.error(err);
            alert('发生未知错误，请重试。');
        } finally {
            startBtn.disabled = false;
            startBtn.textContent = '开始测定';
            imagePlaceholder.classList.remove('loading');
        }
    });

    questionInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') startBtn.click();
    });

    // 解析历史记录文本
    function parseHistoryText(historyText) {
        // 移除开头的换行符
        const text = historyText.trim();
        if (!text) return [];
        
        // 分割每条记录
        const items = text.split('\n\n').filter(item => item.trim() !== '');
        
        // 解析每条记录
        return items.map(item => {
            const lines = item.split('\n');
            let time = '';
            let question = '';
            let answer = '';
            
            lines.forEach(line => {
                if (line.startsWith('[')) {
                    time = line.match(/\[(.*?)\]/)?.[1] || '';
                } else if (line.startsWith('问：')) {
                    question = line.substring(2);
                } else if (line.startsWith('答：')) {
                    answer = line.substring(2);
                }
            });
            
            return { time, question, answer };
        });
    }
    
    // 显示历史记录项
    function displayHistoryItems(items) {
        if (items.length === 0) {
            historyContent.innerHTML = '<div class="history-item"><p>暂无历史记录</p></div>';
            return;
        }
        
        const html = items.map(item => `
            <div class="history-item">
                <div class="time">${item.time}</div>
                <div class="question">${item.question}</div>
                <div class="answer">${item.answer}</div>
            </div>
        `).join('');
        
        historyContent.innerHTML = html;
    }
});

// 添加动画关键帧
const style = document.createElement('style');
style.textContent = `
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-5px); }
    75% { transform: translateX(5px); }
  }
  
  @keyframes pulse {
    0% { transform: scale(1); }
    50% { transform: scale(1.05); }
    100% { transform: scale(1); }
  }
  
  .loading {
    animation: pulse 1s infinite;
  }
  
  .answer-reveal {
    animation: pulse 0.5s;
  }
`;
document.head.appendChild(style);