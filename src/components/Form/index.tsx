import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePoolData } from "@/hooks/usePoolData";
import { Deposit } from "./Deposit";
import { Withdraw } from "./Withdraw";

export const Form = ({ className, ...props }: React.ComponentProps<"div">) => {
  const poolData = usePoolData();
  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardContent>
          <Tabs defaultValue="deposit">
            <TabsList className="self-center mb-4">
              <TabsTrigger value="deposit">Deposit</TabsTrigger>
              <TabsTrigger value="withdraw">Withdraw</TabsTrigger>
            </TabsList>
            <TabsContent value="deposit">
              <Deposit poolData={poolData} />
            </TabsContent>
            <TabsContent value="withdraw">
              <Withdraw poolData={poolData} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};
