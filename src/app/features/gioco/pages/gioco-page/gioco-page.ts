import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Navbar } from '../../../../shared/components/navbar/navbar';
import {
  QuizService,
  QuizLeaderboardEntry
} from '../../../../core/services/quiz.service';

import {
  SERIES_QUESTIONS,
  COUPLE_QUESTIONS,
  PERSONAL_QUESTIONS
} from './quiz-question-banks';

export interface QuizQuestion {
  question: string;
  answers: string[];
  correctAnswer: number;
  explanation: string;
}

interface QuizRound {
  title: string;
  subtitle: string;
  questions: QuizQuestion[];
}

@Component({
  selector: 'app-gioco-page',
  standalone: true,
  imports: [RouterLink, Navbar],
  templateUrl: './gioco-page.html',
  styleUrl: './gioco-page.css'
})
export class GiocoPage implements OnInit {

  private quizService = inject(QuizService);
  private cdr = inject(ChangeDetectorRef);

  stage: 'intro' | 'playing' | 'result' = 'intro';

  playerName = '';
  keyword = '';

  leaderboard: QuizLeaderboardEntry[] = [];

  isLoadingLeaderboard = false;
  isSavingResult = false;
  resultSaved = false;

  leaderboardError = '';
  resultError = '';

  roundIndex = 0;
  questionIndex = 0;
  score = 0;
  selectedAnswer: number | null = null;

  readonly rounds: QuizRound[] = [
    {
      title: 'Guess the Show',
      subtitle: 'Riconosci la serie dagli indizi!',
      questions: []
    },
    {
      title: 'Couple Goals',
      subtitle: 'Quanto conoscete le coppie più famose?',
      questions: []
    },
    {
      title: 'How Well Do You Know Us?',
      subtitle: 'Adesso si parla dei veri protagonisti!',
      questions: []
    }
  ];

  gameRounds: QuizRound[] = [];

  ngOnInit(): void {
    this.loadLeaderboard();
  }

  get currentRound(): QuizRound {
    return this.gameRounds[this.roundIndex];
  }

  get currentQuestion(): QuizQuestion {
    return this.currentRound.questions[this.questionIndex];
  }

  get totalQuestions(): number {
    return 20;
  }

  get completedQuestions(): number {
    let completed = this.questionIndex;

    for (let i = 0; i < this.roundIndex; i++) {
      completed += this.gameRounds[i].questions.length;
    }

    return completed;
  }

  get progress(): number {
    return (this.completedQuestions / this.totalQuestions) * 100;
  }

  get questionNumber(): number {
    return this.completedQuestions + 1;
  }

  get actNumber(): number {
    return this.stage === 'result' ? 5 : this.roundIndex + 2;
  }

  get actName(): string {
    if (this.stage === 'result') {
      return 'Grand Finale';
    }

    return [
      'Grand Opening',
      'Guess the Show',
      'Couple Goals',
      'Erika & Luca Files',
      'Grand Finale'
    ][this.actNumber - 1];
  }

  get isCorrect(): boolean {
    return this.selectedAnswer === this.currentQuestion.correctAnswer;
  }

  get isLastQuestion(): boolean {
    return this.completedQuestions === this.totalQuestions - 1;
  }

  get resultTitle(): string {
    const percentage = this.score / this.totalQuestions;

    if (percentage >= 0.85) {
      return 'The Ultimate Wedding Expert';
    }

    if (percentage >= 0.65) {
      return 'Certified Love Story Expert';
    }

    if (percentage >= 0.4) {
      return 'Amico di famiglia... forse!';
    }

    return 'Comparse nella nostra sitcom';
  }

  get resultMessage(): string {
    const percentage = this.score / this.totalQuestions;

    if (percentage >= 0.85) {
      return 'Conoscete davvero tutto di noi. Sospettiamo che abbiate accesso ai nostri messaggi!';
    }

    if (percentage >= 0.65) {
      return 'Niente male! Potete considerarvi parte ufficiale del nostro cast.';
    }

    if (percentage >= 0.4) {
      return 'Vi vogliamo bene lo stesso. Ma forse dovremmo raccontarvi qualche episodio in più!';
    }

    return 'Dobbiamo conoscerci meglio! Per fortuna al matrimonio ci sarà modo di recuperare.';
  }

  get scorePercentage(): number {
    return Math.round((this.score / this.totalQuestions) * 100);
  }

  // Carica la classifica condivisa
  loadLeaderboard(): void {
    this.isLoadingLeaderboard = true;
    this.leaderboardError = '';

    this.cdr.markForCheck();

    this.quizService.getLeaderboard().subscribe({
      next: (results) => {
        this.leaderboard = results;
        this.isLoadingLeaderboard = false;

        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Errore caricamento classifica:', error);

        this.leaderboardError =
          'Non è stato possibile caricare la classifica.';

        this.isLoadingLeaderboard = false;

        this.cdr.detectChanges();
      }
    });
  }

  // Avvia il quiz
  startGame(): void {

    if (!this.playerName.trim()) {
      return;
    }

    if (this.keyword.length < 4) {
      return;
    }

    this.resultError = '';
    this.resultSaved = false;

    this.gameRounds = this.rounds.map((round, index) => {

      let questions: QuizQuestion[];

      if (index === 0) {
        questions = this.shuffle([...SERIES_QUESTIONS]).slice(0, 7);
      } else if (index === 1) {
        questions = this.shuffle([...COUPLE_QUESTIONS]).slice(0, 7);
      } else {
        questions = this.shuffle([...PERSONAL_QUESTIONS]).slice(0, 6);
      }

      return {
        ...round,
        questions
      };
    });

    this.stage = 'playing';
    this.roundIndex = 0;
    this.questionIndex = 0;
    this.score = 0;
    this.selectedAnswer = null;
  }

  // Seleziona una risposta
  selectAnswer(index: number): void {

    if (this.selectedAnswer !== null) {
      return;
    }

    this.selectedAnswer = index;

    if (index === this.currentQuestion.correctAnswer) {
      this.score++;
    }
  }

  // Passa alla domanda successiva
  nextQuestion(): void {

    if (this.selectedAnswer === null) {
      return;
    }

    this.selectedAnswer = null;

    if (this.questionIndex < this.currentRound.questions.length - 1) {
      this.questionIndex++;
      return;
    }

    if (this.roundIndex < this.gameRounds.length - 1) {
      this.roundIndex++;
      this.questionIndex = 0;
      return;
    }

    this.stage = 'result';
    this.submitResult();
  }

  // Salva il risultato sul backend
  submitResult(): void {

    this.isSavingResult = true;
    this.resultError = '';
    this.resultSaved = false;

    this.cdr.detectChanges();

    this.quizService.saveResult({
      playerName: this.playerName.trim(),
      keyword: this.keyword,
      score: this.score
    }).subscribe({

      next: () => {
        this.isSavingResult = false;
        this.resultSaved = true;
        this.loadLeaderboard();
      },

      error: (error) => {
        this.isSavingResult = false;

        if (error.status === 401) {
          this.resultError =
            'Nome o parola chiave non corretti. Controllate i dati inseriti.';
        } else {
          this.resultError =
            'Non è stato possibile salvare il risultato. Riprova tra poco.';
        }
      }
    });
  }

  // Ricomincia una partita mantenendo le credenziali
  restartGame(): void {
    this.startGame();
  }

  // Mescola casualmente le domande
  private shuffle<T>(items: T[]): T[] {

    for (let i = items.length - 1; i > 0; i--) {

      const j = Math.floor(Math.random() * (i + 1));

      [items[i], items[j]] = [items[j], items[i]];
    }

    return items;
  }
}
