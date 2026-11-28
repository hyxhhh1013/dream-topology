import React from 'react';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[DreamTop ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#0B0D18] text-white px-6">
          <div className="max-w-sm w-full text-center rounded-3xl p-8 bg-white/5 border border-white/10 backdrop-blur-xl">
            <h1 className="text-xl font-bold mb-2">梦境信号暂时中断</h1>
            <p className="text-sm text-white/65 mb-6 leading-relaxed">
              页面渲染遇到意外异常，点击下方按钮即可重新连接梦境拓扑。
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-full bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              刷新恢复
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
