import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/auth';
import logo from "../assets/images/rotary-logo.svg";
import styles from "../assets/styles/LoginPage.module.css";

const LoginPage = () => {
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [error, setError] = useState('');
	const [isLoading, setIsLoading] = useState(false);

	const auth = useAuth();
	const navigate = useNavigate();

	const ids = useMemo(() => {
		const uid = Math.random().toString(36).slice(2, 9);
		return {
			emailId: `email-${uid}`,
			passwordId: `password-${uid}`,
			emailName: `email_${uid}`,
			passwordName: `pwd_${uid}`,
			hiddenUserName: `username_${uid}_hidden`,
			hiddenPwdName: `current-password_${uid}_hidden`
		};
	}, []);

	const emailRef = useRef<HTMLInputElement | null>(null);
	const passwordRef = useRef<HTMLInputElement | null>(null);

	useEffect(() => {
		if (emailRef.current) emailRef.current.readOnly = true;
		if (passwordRef.current) passwordRef.current.readOnly = true;

		const id = window.setTimeout(() => {
			setEmail('');
			setPassword('');
			if (emailRef.current) {
				emailRef.current.value = '';
				emailRef.current.readOnly = false;
			}
			if (passwordRef.current) {
				passwordRef.current.value = '';
				passwordRef.current.readOnly = false;
			}
		}, 400); 

		return () => window.clearTimeout(id);
	}, [ids]);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError('');
		setIsLoading(true);

		try {
			await auth.login(email, password);
			navigate('/', { replace: true });
		} catch (err: any) {
			setError(err.message || 'Login failed. Please check your credentials.');
		} finally {
			setIsLoading(false);
		}
	};

	const handleEmailFocus = () => {
		if (emailRef.current) emailRef.current.readOnly = false;
	};
	const handlePasswordFocus = () => {
		if (passwordRef.current) passwordRef.current.readOnly = false;
	};

	return (
		<div className={styles.container}>
			<div className={styles.wrapper}>
				<div className={styles.description}>
					<div className={styles.logo}>
						<img src={logo} alt="Rotary Club" className={styles.image}/>
						<p className={styles.text}>
							Rotary <span>Youth Exchange</span>
						</p>
					</div>
					<h2 className={styles.title}>
						Camp Management System
					</h2>
					<p className={styles.subtitle}>
						Please sign in to continue
					</p>
				</div>

				<form onSubmit={handleSubmit} className={styles.form} autoComplete="off">
					{/* Hidden dummy fields - browsers often fill these instead of visible inputs */}
					<input
						type="text"
						name="username"
						autoComplete="username"
						id={ids.hiddenUserName}
						style={{ display: 'none' }}
						aria-hidden
					/>
					<input
						type="password"
						name="current-password"
						autoComplete="current-password"
						id={ids.hiddenPwdName}
						style={{ display: 'none' }}
						aria-hidden
					/>

					<div className={styles.inputGroup}>
						{error && (
							<div className={styles.error}>
								{error}
							</div>
						)}
						<div className={styles.inputWrapper}>
							<label htmlFor={ids.emailId} className={styles.label}>
								Email
							</label>
							<input
								id={ids.emailId}
								name={ids.emailName}               // randomized name to avoid matching saved credentials
								type="email"
								autoComplete="off"
								required
								className={styles.input}
								placeholder="example@example.com"
								value={email}
								ref={emailRef}
								onFocus={handleEmailFocus}
								onChange={(e) => setEmail(e.target.value)}
							/>
						</div>
						<div className={styles.inputWrapper}>
							<label htmlFor={ids.passwordId} className={styles.label}>
								Password
							</label>
							<input
								id={ids.passwordId}
								name={ids.passwordName}           
								type="password"
								autoComplete="off"
								required
								className={styles.input}
                                placeholder="password"
								value={password}
								ref={passwordRef}
								onFocus={handlePasswordFocus}
								onChange={(e) => setPassword(e.target.value)}
							/>
						</div>
					</div>

					<div>
						<button
							type="submit"
							disabled={isLoading}
							className={styles.button}
						>
							{isLoading ? "Signing in..." : "Sign in"}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
};

export default LoginPage;
