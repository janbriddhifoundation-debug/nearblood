import {after} from "next/server";

// Runs slow side effects (email, WhatsApp) after the response is sent, so users never wait on a mail server.
// Outside a request (scripts, tests) it just runs the task. Errors are logged, never thrown.
export function runInBackground(task: () => Promise<unknown>) {
	const safeTask = () => task().catch((error) => console.error("Background task failed:", error));

	try {
		after(safeTask);
	} catch {
		void safeTask();
	}
}
