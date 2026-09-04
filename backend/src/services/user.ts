import "dotenv/config";
import { prisma } from "../../lib/prisma";
import { transporter } from "../../lib/nodemailer";
import type { Role } from "../types";

export async function createUser(email: string, name: string) {
    const user = await prisma.user.create({data: {
        email,
        name
    }})

    const activationUrl = new URL("/user/activate", process.env.URL)
    activationUrl.searchParams.set("email", email)

    await transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to: process.env.EMAIL_FROM,
        subject: "Activation",
        html: `<p>A new user wants to create an account, to appreve click</p><a href="${activationUrl}">`
    })
}

export async function activateUser(email: string) {
    const token = crypto.randomUUID()
    await prisma.user.update({
        where: {email: email}, 
        data: {
            token: token,
            activated: true
        }
    })

    const authenticateUrl = new URL("/authenticate", process.env.URL)
    authenticateUrl.searchParams.set("token", token)
    authenticateUrl.searchParams.set("email", email)

    await transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to: email,
        subject: "Activation",
        html: `<p>Please click the link to access your account</p><a href="${authenticateUrl}">`
    })
}

export async function authenticateUser(email: string, token: string): Promise<Role | false>{
    const user = await prisma.user.findUnique({
        where: { email }
    });

    if (!user || user.token !== token) return false;

    return user.admin ? "admin" : "user";
}