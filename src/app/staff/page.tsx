import Inbox from '@/features/staff/Inbox'
import {sandbox} from '@/lib/server/db'
import '@/styles/staff.css'
export const dynamic='force-dynamic'
export default function Staff(){return <Inbox demo={sandbox()&&process.env.NEXT_PUBLIC_LOCAL_MEDIA==='true'}/>}
