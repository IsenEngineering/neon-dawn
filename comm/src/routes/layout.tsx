import { onSettled, ParentProps } from "solid-js";

export default (props: ParentProps) => {
	onSettled(() => {
		setTimeout(() => location.hash = '', 500)
	})

	return <>
		{props.children}
	</>
}
