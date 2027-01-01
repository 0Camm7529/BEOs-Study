import { handleExamRequest } from '../../../api/lib/exam-service.js';

export function onRequest(context) {
  return handleExamRequest(context.request, context.env);
}
