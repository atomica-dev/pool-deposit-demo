import { useCallback, type FC } from "react";
import { BigNumber } from "bignumber.js";
import { ChevronDownIcon } from "lucide-react";
import { Label } from "@/components/ui/label";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Token = {
  symbol: string;
  decimals: number;
};

interface TokenInputProps {
  value: string;
  onValueChange: (val: string) => void;
  tokens?: Token[];
  selectedToken?: Token | undefined;
  onTokenChange?: (t: Token) => void;
  decimals?: number;
  max?: BigNumber.Value;
  label?: string;
  labelRight?: string;
  placeholder?: string;
  disabled?: boolean;
}

export const TokenInput: FC<TokenInputProps> = ({
  value,
  onValueChange,
  tokens,
  selectedToken,
  onTokenChange,
  max,
  label = "Amount",
  labelRight,
  placeholder = "0.0",
  disabled,
}) => {
  const allowedDecimals = selectedToken?.decimals ?? 18;

  const sanitize = useCallback(
    (raw: string) => {
      let v = raw.replace(/[^\d.]/g, "");
      const parts = v.split(".");
      if (parts.length > 2) v = parts[0] + "." + parts.slice(1).join("");

      if (v.startsWith("00")) {
        v = v.replace(/^0+/, "");
        if (v === "") v = "0";
      }
      if (v.startsWith(".")) v = "0" + v;
      const [intPart, fracPart] = v.split(".");
      if (fracPart && fracPart.length > allowedDecimals) {
        v = intPart + "." + fracPart.slice(0, allowedDecimals);
      }

      const num = new BigNumber(v);
      if (max !== undefined && v !== "" && !num.isNaN()) {
        if (num.isGreaterThan(max)) v = new BigNumber(max).toFixed();
      }
      return v;
    },
    [allowedDecimals, max]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onValueChange(sanitize(e.target.value));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const allowedKeys = [
      "Backspace",
      "Delete",
      "ArrowLeft",
      "ArrowRight",
      "Tab",
      "Home",
      "End",
    ];
    const isCtrlCmd = e.ctrlKey || e.metaKey;
    if (
      allowedKeys.includes(e.key) ||
      (isCtrlCmd && ["a", "c", "v", "x"].includes(e.key.toLowerCase()))
    ) {
      return;
    }
    const isNumber = /[0-9]/.test(e.key);
    const isDot = e.key === ".";
    if (!isNumber && !isDot) {
      e.preventDefault();
      return;
    }
    if (isDot && (value.includes(".") || allowedDecimals === 0)) {
      e.preventDefault();
    }
  };

  const handleMax = () => {
    if (max === undefined) return;
    const v =
      allowedDecimals > 0
        ? new BigNumber(max)
            .toFixed(allowedDecimals, BigNumber.ROUND_DOWN)
            .replace(/\.?0+$/, "")
        : new BigNumber(max).toFixed(0, BigNumber.ROUND_DOWN);
    onValueChange(sanitize(v));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-4">
        <Label>{label}</Label>
        {labelRight && (
          <span className="text-xs text-muted-foreground">{labelRight}</span>
        )}
      </div>
      <InputGroup>
        {selectedToken && (!tokens || tokens.length <= 1) && (
          <span
            title={selectedToken.symbol}
            className="max-w-[86px] text-sm font-medium pl-3 pr-2 truncate"
          >
            {selectedToken.symbol}
          </span>
        )}
        <InputGroupInput
          inputMode="decimal"
          placeholder={placeholder}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          className="text-right"
          disabled={disabled}
        />
        {tokens &&
          ((selectedToken && tokens.length > 1) ||
            (!selectedToken && tokens.length > 0)) && (
            <InputGroupAddon align="inline-start" className="pl-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild disabled={!onTokenChange}>
                  <InputGroupButton
                    variant="secondary"
                    className={onTokenChange ? "!pr-1.5" : undefined}
                    disabled={disabled}
                  >
                    {selectedToken ? selectedToken.symbol : "Select token"}
                    {onTokenChange && (
                      <>
                        {" "}
                        <ChevronDownIcon className="size-3" />
                      </>
                    )}
                  </InputGroupButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  {tokens.map((token) => (
                    <DropdownMenuItem
                      key={token.symbol}
                      onClick={() => onTokenChange?.(token)}
                    >
                      {token.symbol}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </InputGroupAddon>
          )}
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            variant="secondary"
            onClick={handleMax}
            className="cursor-pointer"
            disabled={disabled}
          >
            Max
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  );
};
