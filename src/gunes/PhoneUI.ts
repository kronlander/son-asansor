import { AudioManager } from './AudioManager';

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  time: string;
  isMe?: boolean;
  deleted?: boolean;
}

export interface ReplyOption {
  label: string;
  onSelect: () => void;
}

export type PhoneTab = 'group' | 'melis' | 'dialpad';

export class PhoneUI {
  private root: HTMLElement;
  private phoneModal: HTMLElement;
  private bannerEl: HTMLElement;
  private timeEl: HTMLElement;
  private flashBadge: HTMLElement;
  private chatTitleEl: HTMLElement;
  private messagesEl: HTMLElement;
  private repliesEl: HTMLElement;
  private dialpadView: HTMLElement;
  private chatView: HTMLElement;
  private dialDisplay: HTMLElement;

  private audio: AudioManager;
  private activeTab: PhoneTab = 'group';
  private isOpen = false;
  private groupMessages: ChatMessage[] = [];
  private melisMessages: ChatMessage[] = [];
  private pendingReplies: ReplyOption[] = [];
  private dialBuffer = '';
  private onCall112?: () => void;
  private onCloseCallback?: () => void;

  constructor(audio: AudioManager) {
    this.audio = audio;
    this.root = document.getElementById('phone-ui-root')!;
    this.phoneModal = document.getElementById('phone-device')!;
    this.bannerEl = document.getElementById('phone-notif-banner')!;
    this.timeEl = document.getElementById('phone-clock')!;
    this.flashBadge = document.getElementById('phone-flash-badge')!;
    this.chatTitleEl = document.getElementById('phone-chat-title')!;
    this.messagesEl = document.getElementById('phone-messages')!;
    this.repliesEl = document.getElementById('phone-replies')!;
    this.dialpadView = document.getElementById('phone-dialpad-view')!;
    this.chatView = document.getElementById('phone-chat-view')!;
    this.dialDisplay = document.getElementById('dial-number-display')!;

    this.bindEvents();
  }

  private bindEvents(): void {
    document.getElementById('tab-group')?.addEventListener('click', () => this.switchTab('group'));
    document.getElementById('tab-melis')?.addEventListener('click', () => this.switchTab('melis'));
    document.getElementById('tab-dialpad')?.addEventListener('click', () => this.switchTab('dialpad'));
    document.getElementById('phone-close-btn')?.addEventListener('click', () => this.close());

    document.querySelectorAll('.dial-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const digit = (btn as HTMLElement).dataset.digit || '';
        this.audio.playDialBeep(digit);
        if (this.dialBuffer.length < 11) {
          this.dialBuffer += digit;
          this.dialDisplay.textContent = this.dialBuffer || '---';
        }
      });
    });

    document.getElementById('dial-clear-btn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.dialBuffer = this.dialBuffer.slice(0, -1);
      this.dialDisplay.textContent = this.dialBuffer || '---';
    });

    document.getElementById('dial-call-btn')?.addEventListener('click', () => {
      if (this.dialBuffer === '112' || this.dialBuffer === '155') {
        this.audio.playTone(440, 0.3, 'sine', 0.2);
        this.onCall112?.();
      } else {
        this.audio.playTone(220, 0.2, 'sawtooth', 0.15);
        this.dialDisplay.textContent = '112 ARA!';
        setTimeout(() => {
          this.dialDisplay.textContent = this.dialBuffer || '---';
        }, 900);
      }
    });
  }

  setClock(clock: string): void {
    this.timeEl.textContent = clock;
  }

  setFlashActive(active: boolean): void {
    this.flashBadge.classList.toggle('hidden', !active);
  }

  setOnCall112(cb: () => void): void {
    this.onCall112 = cb;
  }

  setOnClose(cb: () => void): void {
    this.onCloseCallback = cb;
  }

  open(tab?: PhoneTab): void {
    if (tab) this.activeTab = tab;
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.phoneModal.classList.remove('hidden');
    this.switchTab(this.activeTab);
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  close(): void {
    this.isOpen = false;
    this.phoneModal.classList.add('hidden');
    this.onCloseCallback?.();
  }

  get opened(): boolean {
    return this.isOpen;
  }

  switchTab(tab: PhoneTab): void {
    this.activeTab = tab;
    document.querySelectorAll('.phone-tab-btn').forEach((b) => b.classList.remove('active'));
    document.getElementById(`tab-${tab}`)?.classList.add('active');

    if (tab === 'dialpad') {
      this.chatView.classList.add('hidden');
      this.dialpadView.classList.remove('hidden');
      this.chatTitleEl.textContent = 'Acil Arama // 112';
    } else {
      this.dialpadView.classList.add('hidden');
      this.chatView.classList.remove('hidden');
      this.chatTitleEl.textContent =
        tab === 'group' ? 'Güneş Sitesi Sakinleri (14)' : 'Melis Abla (Çevrimiçi)';
      this.renderMessages();
    }
  }

  addGroupMessage(msg: ChatMessage, notify = true): void {
    this.groupMessages.push(msg);
    if (notify) {
      this.audio.playWhatsAppDing();
      this.showBanner(`Güneş Sitesi Sakinleri — ${msg.sender}`, msg.text);
    }
    if (this.activeTab === 'group') this.renderMessages();
  }

  deleteGroupMessage(id: string): void {
    const found = this.groupMessages.find((m) => m.id === id);
    if (found) {
      found.deleted = true;
      found.text = '🚫 Bu mesaj silindi';
    }
    if (this.activeTab === 'group') this.renderMessages();
  }

  addMelisMessage(msg: ChatMessage, notify = true): void {
    this.melisMessages.push(msg);
    if (notify && !msg.isMe) {
      this.audio.playWhatsAppDing();
      this.showBanner('Melis Abla', msg.text);
    }
    if (this.activeTab === 'melis') this.renderMessages();
  }

  setReplies(options: ReplyOption[]): void {
    this.pendingReplies = options;
    this.renderReplies();
  }

  clearMessages(): void {
    this.groupMessages = [];
    this.melisMessages = [];
    this.pendingReplies = [];
    this.dialBuffer = '';
    this.dialDisplay.textContent = '---';
    this.renderMessages();
    this.renderReplies();
  }

  showBanner(title: string, body: string): void {
    const titleEl = document.getElementById('banner-title')!;
    const bodyEl = document.getElementById('banner-body')!;
    titleEl.textContent = title;
    bodyEl.textContent = body;
    this.root.classList.remove('hidden');
    this.bannerEl.classList.remove('hidden');
    setTimeout(() => {
      this.bannerEl.classList.add('hidden');
    }, 5200);
  }

  private renderMessages(): void {
    const list = this.activeTab === 'group' ? this.groupMessages : this.melisMessages;
    this.messagesEl.innerHTML = '';
    for (const m of list) {
      const bubble = document.createElement('div');
      bubble.className = `wa-bubble ${m.isMe ? 'me' : 'other'} ${m.deleted ? 'deleted' : ''}`;
      bubble.innerHTML = `
        ${!m.isMe ? `<div class="wa-sender">${m.sender}</div>` : ''}
        <div class="wa-text">${m.text}</div>
        <div class="wa-time">${m.time}</div>
      `;
      this.messagesEl.appendChild(bubble);
    }
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
    this.renderReplies();
  }

  private renderReplies(): void {
    this.repliesEl.innerHTML = '';
    if (this.activeTab !== 'melis' || this.pendingReplies.length === 0) return;
    for (const opt of this.pendingReplies) {
      const btn = document.createElement('button');
      btn.className = 'wa-reply-btn';
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        this.audio.playSendWhoosh();
        this.pendingReplies = [];
        this.renderReplies();
        opt.onSelect();
      });
      this.repliesEl.appendChild(btn);
    }
  }
}
