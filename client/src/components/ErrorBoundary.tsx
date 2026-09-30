import { AlertTriangle, Download, RotateCcw, Trash2 } from "lucide-react";
import { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  backupFailed: boolean;
}

/** 이 앱이 브라우저에 남기는 값은 모두 이 접두어를 쓴다(localStore·wellnessPreferences). */
const APP_STORAGE_PREFIX = "fit-atlas-";

/**
 * 저장된 값이 손상되면 새로고침해도 같은 오류가 되풀이된다.
 * 그래서 영어 문구와 스택 트레이스 대신 무엇을 하면 되는지 한국어로 알리고,
 * 백업을 받은 뒤 이 기기의 Fit Atlas 데이터만 지우는 길을 둔다.
 */
class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, backupFailed: false };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  private downloadBackup = async () => {
    try {
      // 오류 화면에서만 쓰므로 첫 화면 번들에 넣지 않는다.
      const store = await import("@/lib/localStore");
      // 각 읽기 함수가 값을 검증하므로 손상된 항목은 빠지고 가져오기로 되살릴 수 있는 파일이 된다.
      store.downloadBackup(
        store.readTrainingLogs(),
        store.readLocalProfile(),
        store.readLocalCheckin(),
        store.readLocalWeeklyPlan(),
        store.readLocalExplorePreferences()
      );
      this.setState({ backupFailed: false });
    } catch {
      this.setState({ backupFailed: true });
    }
  };

  private resetDeviceData = () => {
    const confirmed = window.confirm(
      [
        "이 브라우저에 저장된 Fit Atlas 데이터(운동 기록·프로필·체크인·주간 계획·회복 기록)를 모두 지웁니다.",
        "되돌릴 수 없으니 먼저 '백업 받기'로 파일을 받아 두기를 권합니다.",
        "",
        "지금 초기화할까요?",
      ].join("\n")
    );
    if (!confirmed) return;
    try {
      const keys = Array.from(
        { length: window.localStorage.length },
        (_, index) => window.localStorage.key(index)
      ).filter((key): key is string =>
        Boolean(key?.startsWith(APP_STORAGE_PREFIX))
      );
      keys.forEach(key => window.localStorage.removeItem(key));
    } catch {
      // 저장소에 접근할 수 없으면 지울 것도 없다. 다시 불러오기만 한다.
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center min-h-screen p-8 bg-background">
          <div className="flex flex-col items-center w-full max-w-2xl p-8">
            <AlertTriangle
              size={48}
              className="text-destructive mb-6 flex-shrink-0"
            />

            <h2 className="text-xl mb-4">화면을 표시하지 못했습니다</h2>

            <p className="mb-2 text-center">
              먼저 새로고침해 보세요. 계속 같은 화면이 나오면 이 브라우저에
              저장된 데이터 일부를 읽지 못한 것일 수 있습니다.
            </p>
            <p className="mb-6 text-center text-muted-foreground">
              그럴 때는 백업을 먼저 받은 뒤 이 기기 데이터를 초기화하고, 받은
              파일을 &lsquo;백업 가져오기&rsquo;로 다시 불러오세요.
            </p>

            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={() => window.location.reload()}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 cursor-pointer"
              >
                <RotateCcw size={16} />
                새로고침
              </button>
              <button
                onClick={this.downloadBackup}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-muted hover:opacity-90 cursor-pointer"
              >
                <Download size={16} />
                백업 받기
              </button>
              <button
                onClick={this.resetDeviceData}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-muted text-destructive hover:opacity-90 cursor-pointer"
              >
                <Trash2 size={16} />이 기기 데이터 초기화 (백업 먼저 받기 권장)
              </button>
            </div>

            {this.state.backupFailed && (
              <p className="mt-4 text-destructive" role="alert">
                백업 파일을 만들지 못했습니다. 브라우저 저장소에 접근할 수
                있는지 확인해 주세요.
              </p>
            )}

            {this.state.error?.message && (
              <details className="mt-6 w-full text-sm text-muted-foreground">
                <summary className="cursor-pointer">
                  문제 신고용 오류 내용
                </summary>
                <p className="mt-2 break-words">{this.state.error.message}</p>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
