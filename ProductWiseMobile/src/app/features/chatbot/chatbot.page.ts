import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { IonContent, LoadingController, ToastController } from '@ionic/angular';
import { ApiService } from '../../core/services/api.service';
// Optional: Import AuthService if you need user context for the chatbot
// import { AuthService } from '../../../core/services/auth.service';

interface ChatMessage {
  sender: 'user' | 'bot';
  text: string;
  timestamp: Date;
}

@Component({
  selector: 'app-chatbot',
  templateUrl: './chatbot.page.html',
  styleUrls: ['./chatbot.page.scss'],
  standalone: false // This should be false if this page is part of a module
})
export class ChatbotPage implements OnInit, AfterViewChecked {
  @ViewChild('chatContent', { static: false }) chatContent!: IonContent; // For scrolling

  messages: ChatMessage[] = [];
  newMessage: string = '';
  isSending: boolean = false;
  // private userId: string | null = null; // If you need to send userId to backend

  constructor(
    private apiService: ApiService,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController
    // private authService: AuthService
  ) {}

  ngOnInit() {
    // Example initial message from bot
    this.addBotMessage("Hello! I'm ProductWise Bot. How can I help you with products today?");
    // this.authService.currentUser$.subscribe(user => {
    //   if (user) this.userId = user._id;
    // });
  }

  ngAfterViewChecked() {
    // Scroll to bottom after new messages are rendered
    this.scrollToBottom();
  }

  scrollToBottom(): void {
    if (this.chatContent) {
      this.chatContent.scrollToBottom(300); // 300ms animation duration
    }
  }

  addUserMessage(text: string) {
    this.messages.push({
      sender: 'user',
      text: text,
      timestamp: new Date()
    });
  }

  addBotMessage(text: string) {
    this.messages.push({
      sender: 'bot',
      text: text,
      timestamp: new Date()
    });
  }

  async sendMessage() {
    if (!this.newMessage.trim()) {
      return;
    }

    const userMessageText = this.newMessage;
    this.addUserMessage(userMessageText);
    this.newMessage = ''; // Clear input
    this.isSending = true;

    // Optional: Show a subtle loading indicator or change send icon
    // const loading = await this.loadingCtrl.create({ message: 'Thinking...', duration: 5000 }); // Auto-dismiss
    // await loading.present();

    this.apiService.post<{ userMessage: string, botReply: string }>('/chatbot/interact', { message: userMessageText })
      .subscribe({
        next: async (response) => {
          this.addBotMessage(response.botReply);
          this.isSending = false;
          // await loading.dismiss();
        },
        error: async (err) => {
          console.error('Chatbot error:', err);
          this.addBotMessage("Sorry, I encountered an error. Please try again.");
          this.isSending = false;
          // await loading.dismiss();
          this.presentToast('Could not connect to chatbot.', 'danger');
        }
      });
  }

  async presentToast(message: string, color: string = 'medium', duration: number = 3000) {
    const toast = await this.toastCtrl.create({ message, color, duration, position: 'bottom' });
    toast.present();
  }
}