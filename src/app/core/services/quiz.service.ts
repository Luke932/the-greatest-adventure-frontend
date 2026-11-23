
import { environment } from '../../../environments/environment.prod';
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface QuizResultRequest {
  playerName: string;
  keyword: string;
  score: number;
}

export interface QuizLeaderboardEntry {
  position: number;
  playerName: string;
  score: number;
  totalQuestions: number;
}

@Injectable({
  providedIn: 'root'
})
export class QuizService {

  private http = inject(HttpClient);

  private readonly apiUrl =
    `${environment.apiUrl}/api/public/quiz`;

  // Recupera la classifica dei primi 10 giocatori
  getLeaderboard(): Observable<QuizLeaderboardEntry[]> {
    return this.http.get<QuizLeaderboardEntry[]>(
      `${this.apiUrl}/leaderboard`
    );
  }

  // Registra un nuovo giocatore o aggiorna il suo record
  saveResult(
    request: QuizResultRequest
  ): Observable<QuizLeaderboardEntry> {
    return this.http.post<QuizLeaderboardEntry>(
      `${this.apiUrl}/results`,
      request
    );
  }
}
