const display = document.querySelector("#timer-display"); // 残り時間を表示するHTML要素を取得します。
const minutesInput = document.querySelector("#minutes-input"); // 分を入力するHTML要素を取得します。
const secondsInput = document.querySelector("#seconds-input"); // 秒を入力するHTML要素を取得します。
const startButton = document.querySelector("#start-button"); // StartボタンのHTML要素を取得します。
const pauseButton = document.querySelector("#pause-button"); // PauseボタンのHTML要素を取得します。
const resetButton = document.querySelector("#reset-button"); // ResetボタンのHTML要素を取得します。
const statusText = document.querySelector("#status-text"); // 状態メッセージを表示するHTML要素を取得します。

let initialSeconds = 300; // リセット時に戻す初期時間を秒数で保存します。
let remainingSeconds = initialSeconds; // 現在の残り時間を秒数で保存します。
let timerId = null; // setIntervalのIDを保存し、動作中かどうかの判定にも使います。
let audioContext = null; // ビーフ音を鳴らすためのAudioContextを保存します。

function clampInput(input, max) { // 入力値を0以上、指定された最大値以下に整える関数です。
  const value = Number.parseInt(input.value, 10); // 入力欄の文字を10進数の整数に変換します。

  if (Number.isNaN(value) || value < 0) { // 数字ではない、または0未満の場合を判定します。
    input.value = 0; // 不正な値は入力欄上でも0に直します。
    return 0; // 関数の結果として0を返します。
  } // 不正値チェックの終わりです。

  if (value > max) { // 入力値が最大値を超えているか判定します。
    input.value = max; // 最大値を超えた場合は入力欄上でも最大値に直します。
    return max; // 関数の結果として最大値を返します。
  } // 最大値チェックの終わりです。

  return value; // 問題ない入力値をそのまま返します。
} // clampInput関数の終わりです。

function getInputSeconds() { // 分と秒の入力欄から合計秒数を作る関数です。
  const minutes = clampInput(minutesInput, 999); // 分の入力値を0から999の範囲に整えて取得します。
  const seconds = clampInput(secondsInput, 59); // 秒の入力値を0から59の範囲に整えて取得します。

  return minutes * 60 + seconds; // 分を秒に変換し、秒の入力値と足して返します。
} // getInputSeconds関数の終わりです。

function formatTime(totalSeconds) { // 秒数を「分:秒」の文字に変換する関数です。
  const minutes = Math.floor(totalSeconds / 60); // 合計秒数から分の部分を計算します。
  const seconds = totalSeconds % 60; // 合計秒数から秒の部分を計算します。

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`; // 例として「05:09」の形にして返します。
} // formatTime関数の終わりです。

function updateDisplay() { // 画面上の時間表示を更新する関数です。
  display.textContent = formatTime(remainingSeconds); // 残り秒数を文字に変換して表示します。
} // updateDisplay関数の終わりです。

function getAudioContext() { // ビーフ音用のAudioContextを取得する関数です。
  if (audioContext === null) { // まだAudioContextを作っていないか確認します。
    audioContext = new (window.AudioContext || window.webkitAudioContext)(); // ブラウザに合わせてAudioContextを作成します。
  } // AudioContext作成チェックの終わりです。

  return audioContext; // 作成済み、または新規作成したAudioContextを返します。
} // getAudioContext関数の終わりです。

function playBeep() { // タイマー終了時にビーフ音を鳴らす関数です。
  const context = getAudioContext(); // 音を作るためのAudioContextを取得します。
  const oscillator = context.createOscillator(); // 音の波を作るOscillatorNodeを作成します。
  const gain = context.createGain(); // 音量を調整するGainNodeを作成します。
  const startTime = context.currentTime; // 音を鳴らし始める現在時刻を取得します。
  const endTime = startTime + 0.6; // ビーフ音を0.6秒後に止める時刻を作ります。

  oscillator.type = "square"; // はっきり聞こえる四角波の音にします。
  oscillator.frequency.setValueAtTime(880, startTime); // ビーフ音の高さを880Hzに設定します。
  gain.gain.setValueAtTime(0.001, startTime); // 音の始まりをほぼ無音にしてクリック音を防ぎます。
  gain.gain.exponentialRampToValueAtTime(0.25, startTime + 0.03); // 0.03秒かけて音量を上げます。
  gain.gain.exponentialRampToValueAtTime(0.001, endTime); // 終了時刻までに音量を下げます。
  oscillator.connect(gain); // 音の波を音量調整ノードへ接続します。
  gain.connect(context.destination); // 音量調整後の音をスピーカー出力へ接続します。
  oscillator.start(startTime); // ビーフ音を鳴らし始めます。
  oscillator.stop(endTime); // 指定した終了時刻にビーフ音を止めます。
} // playBeep関数の終わりです。

function setRunningState(isRunning) { // タイマー実行中かどうかに合わせて操作可能状態を切り替える関数です。
  startButton.disabled = isRunning; // 実行中はStartボタンを押せないようにします。
  pauseButton.disabled = !isRunning; // 停止中はPauseボタンを押せないようにします。
  minutesInput.disabled = isRunning; // 実行中は分の入力欄を変更できないようにします。
  secondsInput.disabled = isRunning; // 実行中は秒の入力欄を変更できないようにします。
} // setRunningState関数の終わりです。

function stopTimer() { // タイマーの繰り返し処理を止める関数です。
  clearInterval(timerId); // setIntervalで開始した処理を停止します。
  timerId = null; // タイマーが動いていない状態としてIDを空にします。
  setRunningState(false); // ボタンや入力欄を停止中の状態に戻します。
} // stopTimer関数の終わりです。

function syncFromInputs() { // 入力欄の値をタイマーの内部状態へ反映する関数です。
  initialSeconds = getInputSeconds(); // 入力欄から初期時間を秒数で取得します。
  remainingSeconds = initialSeconds; // 残り時間も初期時間と同じ値にします。
  statusText.textContent = "時間を設定してStartを押してください。"; // 状態メッセージを通常案内に戻します。
  statusText.classList.remove("is-finished"); // 終了時用の赤い表示を外します。
  updateDisplay(); // 画面の時間表示を入力値に合わせて更新します。
} // syncFromInputs関数の終わりです。

function startTimer() { // Startボタンが押されたときにタイマーを開始する関数です。
  if (timerId !== null) { // すでにタイマーが動いているか確認します。
    return; // 動作中なら二重に開始しないように処理を終えます。
  } // 動作中チェックの終わりです。

  if (remainingSeconds <= 0) { // 残り時間が0以下の場合を確認します。
    syncFromInputs(); // 入力欄の値から残り時間を作り直します。
  } // 残り時間チェックの終わりです。

  if (remainingSeconds <= 0) { // 作り直しても0以下か確認します。
    statusText.textContent = "1秒以上に設定してください。"; // 0秒では開始できないことを表示します。
    return; // タイマー開始処理を中止します。
  } // 0秒入力チェックの終わりです。

  statusText.textContent = "タイマー実行中です。"; // 実行中メッセージを表示します。
  statusText.classList.remove("is-finished"); // 終了時用の赤い表示を外します。
  setRunningState(true); // 実行中のボタン・入力欄状態に切り替えます。

  timerId = setInterval(() => { // 1秒ごとに中の処理を繰り返します。
    remainingSeconds -= 1; // 残り時間を1秒減らします。
    updateDisplay(); // 減らした残り時間を画面に表示します。

    if (remainingSeconds <= 0) { // 残り時間が0になったか確認します。
      stopTimer(); // タイマーを停止します。
      playBeep(); // タイマー終了を知らせるビーフ音を鳴らします。
      statusText.textContent = "時間になりました。"; // 完了メッセージを表示します。
      statusText.classList.add("is-finished"); // 完了メッセージ用の赤い表示を付けます。
    } // 完了チェックの終わりです。
  }, 1000); // 繰り返し間隔を1000ミリ秒、つまり1秒に設定します。
} // startTimer関数の終わりです。

function pauseTimer() { // Pauseボタンが押されたときにタイマーを一時停止する関数です。
  if (timerId === null) { // タイマーが動いていないか確認します。
    return; // 動いていない場合は何もせず処理を終えます。
  } // 停止中チェックの終わりです。

  stopTimer(); // タイマーを停止します。
  statusText.textContent = "一時停止中です。"; // 一時停止中であることを表示します。
} // pauseTimer関数の終わりです。

function resetTimer() { // Resetボタンが押されたときに初期時間へ戻す関数です。
  stopTimer(); // 動作中でも停止中でもタイマーを止めます。
  remainingSeconds = initialSeconds; // 残り時間を初期時間に戻します。
  statusText.textContent = "リセットしました。"; // リセットしたことを表示します。
  statusText.classList.remove("is-finished"); // 終了時用の赤い表示を外します。
  updateDisplay(); // 画面の時間表示を初期時間に戻します。
} // resetTimer関数の終わりです。

minutesInput.addEventListener("input", syncFromInputs); // 分が入力されたらタイマーの設定時間を更新します。
secondsInput.addEventListener("input", syncFromInputs); // 秒が入力されたらタイマーの設定時間を更新します。
startButton.addEventListener("click", startTimer); // Startボタンがクリックされたらタイマーを開始します。
pauseButton.addEventListener("click", pauseTimer); // Pauseボタンがクリックされたらタイマーを一時停止します。
resetButton.addEventListener("click", resetTimer); // Resetボタンがクリックされたらタイマーを初期時間へ戻します。

setRunningState(false); // ページを開いた直後は停止中の操作状態にします。
updateDisplay(); // ページを開いた直後に初期時間を画面へ表示します。
